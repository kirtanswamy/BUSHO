'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');

function createHarness() {
  const handlers = new Map();
  const storage = new Map([['busho-lang', 'en']]);
  const textNodes = [];
  const observers = [];
  const selector = {
    tagName: 'SELECT',
    value: 'en',
    options: ['en', 'hi', 'ta', 'te', 'bn', 'mr'].map(value => ({
      value,
      remove() { selector.options = selector.options.filter(option => option !== this); }
    })),
    querySelector(selectorText) {
      const value = selectorText.match(/value="([^"]+)"/)?.[1];
      return value ? this.options.find(option => option.value === value) || null : null;
    },
    addEventListener() {},
    setAttribute() {},
    appendChild(option) { this.options.push(option); }
  };
  const body = {
    nodeType: 1,
    classList: { contains: () => false },
    querySelectorAll: () => []
  };
  const documentElement = {
    lang: 'en',
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name); }
  };
  const document = {
    documentElement,
    body,
    title: '',
    addEventListener(name, handler) {
      const list = handlers.get(name) || [];
      list.push(handler);
      handlers.set(name, list);
    },
    querySelector(selectorText) {
      return selectorText === '#lang-select, #lang-select-footer, [data-pref-language]' ||
        selectorText === '#lang-select' ? selector : null;
    },
    querySelectorAll(selectorText) {
      if (selectorText.includes('lang-select') || selectorText.includes('data-pref-language')) return [selector];
      return [];
    },
    createTreeWalker(root) {
      let index = 0;
      return { nextNode: () => textNodes[index++] || null };
    },
    createElement() {
      return {
        value: '',
        textContent: '',
        setAttribute() {},
        appendChild() {},
        classList: { add() {} }
      };
    }
  };
  const window = {
    location: { pathname: '/worker', search: '' },
    navigator: { language: 'en' },
    addEventListener() {},
    dispatchEvent() {}
  };
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, String(value)); }
  };
  class MockMutationObserver {
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe() {}
  }
  class MockCustomEvent {
    constructor(type, options) { this.type = type; this.detail = options?.detail; }
  }
  const context = {
    window,
    document,
    localStorage,
    navigator: window.navigator,
    MutationObserver: MockMutationObserver,
    CustomEvent: MockCustomEvent,
    URLSearchParams,
    console
  };
  context.globalThis = context;
  vm.runInNewContext(source, context, { filename: 'i18n.js' });

  function dispatch(name, event = {}) {
    for (const handler of handlers.get(name) || []) handler(event);
  }
  function addText(value) {
    const node = {
      nodeType: 3,
      nodeValue: value,
      parentElement: { closest: () => null, querySelectorAll: () => [] }
    };
    textNodes.push(node);
    return node;
  }

  return { window, document, selector, storage, observers, dispatch, addText };
}

test('language selector exposes only English and Hindi and persists both directions', () => {
  const app = createHarness();
  const samples = [
    app.addText('Health Worker Portal'),
    app.addText('My stockout requests'),
    app.addText('Submitted to PHC'),
    app.addText('Sign out')
  ];

  app.dispatch('DOMContentLoaded');
  assert.deepEqual(Array.from(app.window.BUSHO_I18N.getLocales()), ['en', 'hi']);
  assert.deepEqual(app.selector.options.map(option => option.value), ['en', 'hi']);

  app.window.BUSHO_I18N.setLanguage('hi');
  assert.equal(app.document.documentElement.lang, 'hi');
  assert.equal(app.selector.value, 'hi');
  assert.deepEqual(samples.map(node => node.nodeValue), [
    'स्वास्थ्य कर्मी पोर्टल',
    'मेरे दवा कमी अनुरोध',
    'PHC को भेजा गया',
    'साइन आउट'
  ]);
  assert.equal(app.storage.get('busho-lang'), 'hi');

  app.window.BUSHO_I18N.setLanguage('en');
  assert.equal(app.document.documentElement.lang, 'en');
  assert.equal(app.selector.value, 'en');
  assert.deepEqual(samples.map(node => node.nodeValue), [
    'Health Worker Portal',
    'My stockout requests',
    'Submitted to PHC',
    'Sign out'
  ]);
  assert.equal(app.storage.get('busho-lang'), 'en');
});

test('dynamic portal copy is translated without damaging unrelated words', () => {
  const app = createHarness();
  app.dispatch('DOMContentLoaded');
  app.window.BUSHO_I18N.setLanguage('hi');
  const observer = app.observers[0];
  assert.ok(observer, 'dynamic text observer should be installed');
  const added = {
    nodeType: 1,
    querySelectorAll: () => [],
    parentElement: null
  };
  const paragraph = app.addText('My stockout requests are ready.');
  observer.callback([{ type: 'childList', addedNodes: [paragraph] }]);
  assert.equal(paragraph.nodeValue, 'मेरे दवा कमी अनुरोध are ready.');
  app.window.BUSHO_I18N.setLanguage('en');
  assert.equal(paragraph.nodeValue, 'My stockout requests are ready.');
});
