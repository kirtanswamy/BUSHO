(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BUSHO_MEDICINE_CATALOG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // These are BUSHO search/reference candidates, not a government medicine master.
  // Only the Glimepiride 2 mg entry below is directly linked to the Chhattisgarh
  // EDL 2025 source transcription; that transcription remains unreviewed.
  const EDL_URL = 'https://dpdmis.in/faconline/Common/Document/EDL_2025.pdf';
  const NLEM_URL = 'https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadConsumer/nlem2022.pdf';
  const CATEGORY_CODES = {
    'NCD': 'NCD', 'Fever & Pain': 'GEN', 'GI & ORS': 'GI',
    'Antibiotic': 'ABX', 'Maternal & Child': 'MCH', 'Antimalarial': 'MAL',
    'Respiratory': 'RES', 'Topical & Emergency': 'EMR'
  };
  const TYPO_ALIASES = {
    'Glimepiride': ['glimepride','glimipiride','glimepirid','glimipride'],
    'Voglibose': ['voglibos','vogliboze','woglibose'],
    'Paracetamol': ['paracetmol','paracitamol','parasitamol'],
    'Amlodipine': ['amlodepine','amlodipin'],
    'Azithromycin': ['azitromicin'],
    'Metformin': ['metformine']
  };
  const rows = [];
  const counters = Object.create(null);

  function add(category, name, variants, aliases, hindi, sourceStatus) {
    const code = CATEGORY_CODES[category] || 'GEN';
    counters[code] = (counters[code] || 0) + 1;
    const sequence = counters[code];
    for (let i = 0; i < variants.length; i += 1) {
      const rawVariant = variants[i];
      const variant = Array.isArray(rawVariant) ? { strength: rawVariant[0], form: rawVariant[1], unit: rawVariant[2] } : rawVariant;
      const status = variant.status || sourceStatus || 'reference_candidate_unverified';
      rows.push(Object.freeze({
        medicine_code: 'BUSHO-REF-' + code + '-' + String(sequence).padStart(3, '0') + (variants.length > 1 ? String.fromCharCode(65 + i) : ''),
        generic_name: name,
        strength: variant.strength,
        dosage_form: variant.form,
        default_unit: variant.unit,
        category,
        aliases: Object.freeze([name.toLowerCase(), ...(aliases || []).filter(alias => !(TYPO_ALIASES[name] || []).includes(alias))]),
        typo_aliases: Object.freeze((TYPO_ALIASES[name] || []).slice()),
        hindi_label: hindi || name,
        reference_status: status,
        reference_label: status === 'source_linked_unreviewed'
          ? 'Source-linked · review pending'
          : status === 'candidate_not_located_in_edl_transcription'
            ? 'Candidate · not located in EDL transcription'
            : 'Reference candidate · verification pending',
        source_authority: status === 'source_linked_unreviewed'
          ? 'Department of Health and Family Welfare, Government of Chhattisgarh'
          : 'NLEM 2022 / Chhattisgarh EDL 2025 candidate cross-reference',
        source_date: status === 'source_linked_unreviewed' ? '2025-11-12' : null,
        source_url: status === 'source_linked_unreviewed' ? EDL_URL : NLEM_URL
      }));
    }
  }

  // NCD / diabetes / hypertension / cardiovascular reference candidates.
  add('NCD','Amlodipine',[['2.5 mg','tablet','tablets'],['5 mg','tablet','tablets']],['amlo','amlodepine','amlodipin','amlong'],'एम्लोडिपिन');
  add('NCD','Telmisartan',[['20 mg','tablet','tablets'],['40 mg','tablet','tablets'],['80 mg','tablet','tablets']],['telmi'],'टेल्मिसार्टन');
  add('NCD','Atenolol',[['25 mg','tablet','tablets'],['50 mg','tablet','tablets']],['aten','tenormin'],'एटेनोलोल');
  add('NCD','Enalapril',[['2.5 mg','tablet','tablets'],['5 mg','tablet','tablets'],['10 mg','tablet','tablets']],['enal'],'एनालाप्रिल');
  add('NCD','Hydrochlorothiazide',[['12.5 mg','tablet','tablets'],['25 mg','tablet','tablets']],['hctz','hydrochloro'],'हाइड्रोक्लोरोथायज़ाइड');
  add('NCD','Losartan',[['25 mg','tablet','tablets'],['50 mg','tablet','tablets']],['losar'],'लोसार्टन');
  add('NCD','Metformin',[['500 mg','tablet','tablets'],['500 mg','sustained-release tablet','tablets'],['850 mg','tablet','tablets'],['1000 mg','tablet','tablets']],['met','metformine','glycomet','glucophage'],'मेटफॉर्मिन');
  add('NCD','Glimepiride',[['1 mg','tablet','tablets'],['2 mg','tablet','tablets']],['glim','glimepride','glimipiride','glimepirid','glimipride'],'ग्लिमेपिराइड');
  add('NCD','Voglibose',[['0.2 mg','tablet','tablets'],['0.3 mg','tablet','tablets']],['vogli','voglibos','vogliboze','woglibose'],'वोग्लिबोस', 'candidate_not_located_in_edl_transcription');
  add('NCD','Gliclazide',[['40 mg','tablet','tablets'],['80 mg','tablet','tablets']],['glic','gliclazide'],'ग्लिक्लाज़ाइड');
  add('NCD','Insulin (soluble)',[['40 IU/mL','injection','vials'],['100 IU/mL','injection','vials']],['soluble insulin','regular insulin'],'इंसुलिन');
  add('NCD','Insulin premix 30:70',[['40 IU/mL','injection','vials'],['100 IU/mL','injection','vials']],['premix insulin','30 70 insulin'],'प्रीमिक्स इंसुलिन');
  add('NCD','Atorvastatin',[['10 mg','tablet','tablets'],['20 mg','tablet','tablets'],['40 mg','tablet','tablets']],['atorva'],'एटोरवास्टेटिन');
  add('NCD','Aspirin',[['75 mg','tablet','tablets'],['150 mg','tablet','tablets']],['asa','ecosprin'],'एस्पिरिन');
  add('NCD','Clopidogrel',[['75 mg','tablet','tablets']],['clopilet'],'क्लोपिडोग्रेल');
  add('NCD','Furosemide',[['20 mg','tablet','tablets'],['40 mg','tablet','tablets']],['frusemide','lasix'],'फ्यूरोसेमाइड');
  add('NCD','Spironolactone',[['25 mg','tablet','tablets'],['50 mg','tablet','tablets']],['aldactone'],'स्पिरोनोलैक्टोन');
  add('NCD','Levothyroxine',[['25 mcg','tablet','tablets'],['50 mcg','tablet','tablets'],['100 mcg','tablet','tablets']],['thyroxine','eltroxin'],'लेवोथायरॉक्सिन');
  add('NCD','Glibenclamide',[['2.5 mg','tablet','tablets'],['5 mg','tablet','tablets']],['glyburide'],'ग्लिबेनक्लामाइड');
  add('NCD','Nifedipine',[['10 mg','tablet','tablets'],['20 mg','tablet','tablets']],['nifedipin'],'निफेडिपिन');
  add('NCD','Methyldopa',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets']],['aldomet'],'मेथाइलडोपा');
  add('NCD','Isosorbide dinitrate',[['5 mg','tablet','tablets'],['10 mg','tablet','tablets']],['isdn'],'आइसोसॉर्बाइड डाइनाइट्रेट');

  // Fever, pain, allergy and general OPD reference candidates.
  add('Fever & Pain','Paracetamol',[['500 mg','tablet','tablets'],['650 mg','tablet','tablets'],['125 mg/5 mL','oral suspension','bottles']],['pcm','para','acetaminophen','crocin','calpol','dolo','paracetmol','paracitamol','parasitamol'],'पैरासिटामोल');
  add('Fever & Pain','Ibuprofen',[['200 mg','tablet','tablets'],['400 mg','tablet','tablets'],['100 mg/5 mL','oral suspension','bottles']],['ibu','brufen','ibuprofen'],'इबुप्रोफेन');
  add('Fever & Pain','Diclofenac',[['50 mg','tablet','tablets'],['25 mg/mL','injection','vials']],['voveran','diclo'],'डाइक्लोफेनाक');
  add('Fever & Pain','Mefenamic acid',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets']],['meftal'],'मेफेनैमिक एसिड');
  add('Fever & Pain','Cetirizine',[['5 mg','tablet','tablets'],['10 mg','tablet','tablets'],['5 mg/5 mL','oral solution','bottles']],['cetzine','cetcip','zyrtec','setirizine'],'सेटिरिज़िन');
  add('Fever & Pain','Levocetirizine',[['5 mg','tablet','tablets'],['2.5 mg/5 mL','oral solution','bottles']],['levo cetirizine','xyzal','levocet'],'लेवोसेटिरिज़िन');
  add('Fever & Pain','Chlorpheniramine',[['4 mg','tablet','tablets'],['2 mg/5 mL','syrup','bottles']],['chlorphenamine','cpM'],'क्लोरफेनिरामीन');
  add('Fever & Pain','Loratadine',[['10 mg','tablet','tablets'],['5 mg/5 mL','syrup','bottles']],['claritin'],'लोराटाडिन');
  add('Fever & Pain','Naproxen',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets']],['naprosyn'],'नेप्रोक्सेन');
  add('Fever & Pain','Tramadol',[['50 mg','capsule','strips']],['tram'],'ट्रामाडोल');
  add('Fever & Pain','Prednisolone',[['5 mg','tablet','tablets'],['10 mg','tablet','tablets'],['5 mg/5 mL','oral solution','bottles']],['wysolone'],'प्रेडनिसोलोन');
  add('Fever & Pain','Dexamethasone',[['0.5 mg','tablet','tablets'],['4 mg/mL','injection','vials']],['dexona'],'डेक्सामेथासोन');
  add('Fever & Pain','Ketorolac',[['10 mg','tablet','tablets'],['30 mg/mL','injection','vials']],['ketorol'],'केटोरोलैक');
  add('Fever & Pain','Lidocaine',[['2%','injection','vials'],['2%','topical gel','tubes']],['lignocaine','xylocaine'],'लिडोकेन');
  add('Fever & Pain','Calamine',[['8% lotion','lotion','bottles']],['calamine lotion'],'कैलामाइन');

  // Gastrointestinal, hydration and deworming reference candidates.
  add('GI & ORS','Oral rehydration salts (ORS)',[['WHO low-osmolarity','sachet','sachets']],['ors','oral rehydration solution','oral rehydration salts'],'ओआरएस');
  add('GI & ORS','Zinc sulphate',[['20 mg','dispersible tablet','tablets'],['20 mg/5 mL','syrup','bottles']],['zinc sulfate','zinc','zn'],'जिंक सल्फेट');
  add('GI & ORS','Omeprazole',[['20 mg','capsule','strips'],['40 mg','capsule','strips']],['omez'],'ओमेप्राज़ोल');
  add('GI & ORS','Pantoprazole',[['20 mg','tablet','tablets'],['40 mg','tablet','tablets']],['pantop','pantocid'],'पैंटोप्राज़ोल');
  add('GI & ORS','Famotidine',[['20 mg','tablet','tablets'],['40 mg','tablet','tablets']],['famocid'],'फैमोटिडिन');
  add('GI & ORS','Domperidone',[['10 mg','tablet','tablets'],['1 mg/mL','oral suspension','bottles']],['domstal','motilium'],'डोम्पेरिडोन');
  add('GI & ORS','Ondansetron',[['4 mg','tablet','tablets'],['8 mg','tablet','tablets'],['2 mg/5 mL','syrup','bottles']],['ondem'],'ओन्डैनसेट्रॉन');
  add('GI & ORS','Metoclopramide',[['10 mg','tablet','tablets'],['5 mg/mL','injection','vials']],['perinorm'],'मेटोक्लोप्रामाइड');
  add('GI & ORS','Albendazole',[['400 mg','tablet','tablets'],['200 mg/5 mL','suspension','bottles']],['zentel'],'एल्बेंडाज़ोल');
  add('GI & ORS','Mebendazole',[['100 mg','tablet','tablets'],['500 mg','tablet','tablets']],['mebendazol'],'मेबेंडाज़ोल');
  add('GI & ORS','Dicyclomine',[['10 mg','tablet','tablets'],['10 mg/5 mL','syrup','bottles']],['dicycloverine'],'डाइसाइक्लोमीन');
  add('GI & ORS','Bisacodyl',[['5 mg','tablet','tablets'],['10 mg','suppository','strips']],['dulcolax'],'बिसाकोडिल');
  add('GI & ORS','Lactulose',[['10 g/15 mL','oral solution','bottles']],['lactulose syrup'],'लैक्टुलोज़');
  add('GI & ORS','Magnesium hydroxide',[['400 mg/5 mL','oral suspension','bottles']],['milk of magnesia'],'मैग्नीशियम हाइड्रॉक्साइड');
  add('GI & ORS','Sucralfate',[['1 g','tablet','tablets'],['1 g/10 mL','oral suspension','bottles']],['sucralfate'],'सुक्राल्फेट');
  add('GI & ORS','Hyoscine butylbromide',[['10 mg','tablet','tablets'],['20 mg/mL','injection','vials']],['buscopan'],'हायोसीन ब्यूटाइलब्रोमाइड');
  add('GI & ORS','Docusate sodium',[['100 mg','capsule','strips']],['dioctyl'],'डोक्यूसेट सोडियम');

  // Antibiotic / anti-infective reference candidates; not treatment recommendations.
  add('Antibiotic','Amoxicillin',[['250 mg','capsule','strips'],['500 mg','capsule','strips'],['125 mg/5 mL','dry syrup','bottles']],['amox','mox','novamox','amoxicillin'],'अमोक्सिसिलिन');
  add('Antibiotic','Amoxicillin + clavulanic acid',[['625 mg','tablet','tablets'],['457 mg/5 mL','dry syrup','bottles']],['amoxyclav','augmentin','amoxiclav'],'अमोक्सिसिलिन + क्लैवुलैनिक एसिड');
  add('Antibiotic','Azithromycin',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets'],['200 mg/5 mL','dry syrup','bottles']],['azithro','azithral','zithromax','azitromicin'],'अज़िथ्रोमाइसिन');
  add('Antibiotic','Cefixime',[['100 mg','tablet','tablets'],['200 mg','tablet','tablets'],['100 mg/5 mL','dry syrup','bottles']],['cefix','cefixim'],'सेफिक्सिम');
  add('Antibiotic','Ciprofloxacin',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets']],['cipro','ciplox'],'सिप्रोफ्लॉक्सासिन');
  add('Antibiotic','Metronidazole',[['200 mg','tablet','tablets'],['400 mg','tablet','tablets'],['200 mg/5 mL','suspension','bottles']],['metro','flagyl'],'मेट्रोनिडाज़ोल');
  add('Antibiotic','Doxycycline',[['100 mg','capsule','strips']],['doxy','doxicip'],'डॉक्सीसाइक्लिन');
  add('Antibiotic','Cotrimoxazole',[['400 mg + 80 mg','tablet','tablets'],['800 mg + 160 mg','tablet','tablets']],['trimethoprim sulfamethoxazole','septran'],'को-ट्रिमोक्साज़ोल');
  add('Antibiotic','Cephalexin',[['250 mg','capsule','strips'],['500 mg','capsule','strips']],['cefalexin','keflex'],'सेफैलेक्सिन');
  add('Antibiotic','Cefuroxime',[['250 mg','tablet','tablets'],['500 mg','tablet','tablets']],['cefuroxime axetil'],'सेफ्यूरॉक्सिम');
  add('Antibiotic','Ceftriaxone',[['250 mg','injection','vials'],['500 mg','injection','vials'],['1 g','injection','vials']],['ceftriax'],'सेफ्ट्रियाक्सोन');
  add('Antibiotic','Gentamicin',[['0.3%','eye drops','bottles'],['0.3%','ear drops','bottles'],['40 mg/mL','injection','vials']],['gentamicin drops'],'जेंटामाइसिन');
  add('Antibiotic','Amikacin',[['250 mg/2 mL','injection','vials'],['500 mg/2 mL','injection','vials']],['amikacin'],'अमिकासिन');
  add('Antibiotic','Nitrofurantoin',[['50 mg','capsule','strips'],['100 mg','capsule','strips']],['nitro'],'नाइट्रोफ्यूरैन्टोइन');
  add('Antibiotic','Cloxacillin',[['250 mg','capsule','strips'],['500 mg','capsule','strips']],['clox'],'क्लोक्सासिलिन');
  add('Antibiotic','Flucloxacillin',[['250 mg','capsule','strips'],['500 mg','capsule','strips']],['fluclox'],'फ्लुक्लोक्सासिलिन');
  add('Antibiotic','Chloramphenicol',[['0.5%','eye drops','bottles'],['250 mg','capsule','strips']],['chloromycetin'],'क्लोरैम्फेनिकॉल');
  add('Antibiotic','Mupirocin',[['2%','topical ointment','tubes']],['t-bact'],'म्यूपिरोसिन');

  // Antimalarial / programme medicine reference candidates.
  add('Antimalarial','Chloroquine',[['150 mg base','tablet','tablets'],['250 mg phosphate','tablet','tablets']],['chloroquine phosphate'],'क्लोरोक्वीन');
  add('Antimalarial','Primaquine',[['7.5 mg','tablet','tablets'],['15 mg','tablet','tablets']],['primaquin'],'प्राइमाक्वीन');
  add('Antimalarial','Artesunate',[['50 mg','tablet','tablets'],['100 mg','tablet','tablets']],['artesunat'],'आर्टीसुनेट');
  add('Antimalarial','Lumefantrine',[['120 mg','tablet','tablets']],['lumefantrine'],'ल्यूमिफैन्ट्रिन');
  add('Antimalarial','Artemether + lumefantrine',[['20 mg + 120 mg','tablet','tablets'],['80 mg + 480 mg','tablet','tablets']],['act','coartem'],'आर्टेमेथर + ल्यूमिफैन्ट्रिन');
  add('Antimalarial','Quinine',[['300 mg','tablet','tablets'],['600 mg','tablet','tablets']],['quinine sulphate'],'कुनैन');

  // Maternal, child and nutrition reference candidates.
  add('Maternal & Child','Iron + folic acid (adult)',[['60 mg elemental iron + 500 mcg folic acid','tablet','tablets']],['ifa','iron folic acid','iron folate','adult ifa'],'आयरन + फोलिक एसिड');
  add('Maternal & Child','Iron + folic acid (adolescent)',[['45 mg elemental iron + 400 mcg folic acid','tablet','tablets']],['weekly ifa','wifs','adolescent ifa'],'किशोर आयरन + फोलिक एसिड');
  add('Maternal & Child','Iron + folic acid (paediatric)',[['20 mg elemental iron + 100 mcg folic acid','tablet','tablets'],['20 mg elemental iron/ mL','syrup','bottles']],['paediatric ifa','child ifa'],'बाल आयरन + फोलिक एसिड');
  add('Maternal & Child','Folic acid',[['400 mcg','tablet','tablets'],['5 mg','tablet','tablets']],['folvite'],'फोलिक एसिड');
  add('Maternal & Child','Calcium carbonate',[['500 mg','tablet','tablets']],['calcium'],'कैल्शियम कार्बोनेट');
  add('Maternal & Child','Calcium + vitamin D3',[['500 mg + 250 IU','tablet','tablets']],['calcium d3','shelcal'],'कैल्शियम + विटामिन डी3');
  add('Maternal & Child','Vitamin A',[['100000 IU','oral solution','bottles'],['200000 IU','oral solution','bottles']],['retinol'],'विटामिन ए');
  add('Maternal & Child','Cholecalciferol (vitamin D3)',[['60000 IU','sachet','sachets'],['1000 IU','tablet','tablets']],['vitamin d3','uprise d3'],'कोलेकैल्सीफेरॉल');
  add('Maternal & Child','Vitamin B-complex',[['standard adult formulation','tablet','tablets'],['standard paediatric formulation','syrup','bottles']],['b complex','becosules'],'विटामिन बी-कॉम्प्लेक्स');
  add('Maternal & Child','Pyridoxine (vitamin B6)',[['10 mg','tablet','tablets'],['25 mg','tablet','tablets']],['vitamin b6'],'पाइरिडॉक्सिन');
  add('Maternal & Child','Magnesium sulphate',[['50%','injection','vials']],['mgso4'],'मैग्नीशियम सल्फेट');
  add('Maternal & Child','Oxytocin',[['5 IU/mL','injection','vials']],['pitocin'],'ऑक्सीटोसिन');
  add('Maternal & Child','Misoprostol',[['200 mcg','tablet','tablets']],['misoprost'],'मिसोप्रोस्टोल');

  // Respiratory reference candidates.
  add('Respiratory','Salbutamol',[['2 mg','tablet','tablets'],['4 mg','tablet','tablets'],['2 mg/5 mL','syrup','bottles'],['5 mg/mL','nebuliser solution','vials']],['albuterol','asthalin','salbutamol'],'साल्बुटामोल');
  add('Respiratory','Budesonide',[['100 mcg/dose','inhaler','bottles'],['0.5 mg/mL','nebuliser solution','vials']],['budesonide'],'बुडेसोनाइड');
  add('Respiratory','Ipratropium',[['20 mcg/dose','inhaler','bottles'],['250 mcg/mL','nebuliser solution','vials']],['ipratropium bromide'],'इप्राट्रोपियम');
  add('Respiratory','Montelukast',[['5 mg','chewable tablet','tablets'],['10 mg','tablet','tablets'],['4 mg','granules','sachets']],['montek'],'मोंटेलुकास्ट');
  add('Respiratory','Bromhexine',[['4 mg/5 mL','syrup','bottles'],['8 mg','tablet','tablets']],['bromhexine hydrochloride'],'ब्रोमहेक्सिन');
  add('Respiratory','Dextromethorphan',[['10 mg/5 mL','syrup','bottles']],['dextro'],'डेक्स्ट्रोमेथॉर्फ़न');
  add('Respiratory','Pheniramine maleate',[['2.5 mg/5 mL','syrup','bottles'],['22.75 mg/mL','injection','vials']],['pheniramine'],'फेनिरामीन');
  add('Respiratory','Theophylline',[['100 mg','tablet','tablets'],['200 mg','tablet','tablets']],['theo'],'थियोफिलीन');
  add('Respiratory','Aminophylline',[['25 mg/mL','injection','vials']],['aminophylline'],'एमिनोफिलीन');
  add('Respiratory','Adrenaline (epinephrine)',[['1 mg/mL','injection','vials']],['epinephrine'],'एड्रेनालिन');

  // Topical, eye/ear, antiseptic and emergency reference candidates.
  add('Topical & Emergency','Povidone-iodine',[['5%','solution','bottles'],['10%','solution','bottles']],['betadine','povidone iodine'],'पोविडोन-आयोडीन');
  add('Topical & Emergency','Silver sulfadiazine',[['1%','cream','tubes']],['silver sulphadiazine'],'सिल्वर सल्फाडायज़ीन');
  add('Topical & Emergency','Clotrimazole',[['1%','cream','tubes'],['1%','topical solution','bottles']],['canesten'],'क्लोट्रिमाज़ोल');
  add('Topical & Emergency','Gentamicin eye drops',[['0.3%','eye drops','bottles']],['gentamicin ophthalmic'],'जेंटामाइसिन आई ड्रॉप');
  add('Topical & Emergency','Chloramphenicol eye drops',[['0.5%','eye drops','bottles']],['chloramphenicol ophthalmic'],'क्लोरैम्फेनिकॉल आई ड्रॉप');
  add('Topical & Emergency','Mupirocin',[['2%','ointment','tubes']],['t bact'],'म्यूपिरोसिन');
  add('Topical & Emergency','Hydrocortisone',[['1%','cream','tubes'],['100 mg','injection','vials']],['hydrocortisone sodium succinate'],'हाइड्रोकॉर्टिसोन');
  add('Topical & Emergency','Normal saline',[['0.9%','IV infusion','bottles']],['ns','sodium chloride'],'नॉर्मल सलाइन');
  add('Topical & Emergency','Ringer lactate',[['standard IV infusion','IV infusion','bottles']],['rl','ringer solution'],'रिंगर लैक्टेट');
  add('Topical & Emergency','Dextrose',[['5%','IV infusion','bottles'],['10%','IV infusion','bottles'],['25%','injection','vials']],['dns glucose','glucose infusion'],'डेक्स्ट्रोज़');
  add('Topical & Emergency','Atropine',[['0.6 mg/mL','injection','vials']],['atropine sulphate'],'एट्रोपीन');
  add('Topical & Emergency','Hydrocortisone sodium succinate',[['100 mg','injection','vials']],['solucortef'],'हाइड्रोकॉर्टिसोन सोडियम सक्सिनेट');
  add('Topical & Emergency','Calcium gluconate',[['10%','injection','vials']],['calcium gluconate'],'कैल्शियम ग्लूकोनेट');
  add('Topical & Emergency','Diazepam',[['5 mg/mL','injection','vials'],['5 mg','tablet','tablets']],['valium'],'डायज़ेपाम');
  add('Topical & Emergency','Activated charcoal',[['250 mg','tablet','tablets']],['charcoal'],'एक्टिवेटेड चारकोल');

  // Specific source-linked row: Chhattisgarh EDL 2025 lists Glimepiride Tablet 2 mg.
  const glimepiride = rows.find(row => row.generic_name === 'Glimepiride' && row.strength === '2 mg');
  if (glimepiride) {
    const index = rows.indexOf(glimepiride);
    rows[index] = Object.freeze({
      ...glimepiride,
      reference_status: 'source_linked_unreviewed',
      reference_label: 'Chhattisgarh EDL 2025 source transcription · review pending',
      source_authority: 'Department of Health and Family Welfare, Government of Chhattisgarh',
      source_date: '2025-11-12',
      source_url: EDL_URL,
    });
  }

  const byCode = new Map(rows.map(row => [row.medicine_code, row]));
  const frozen = Object.freeze(rows.slice());

  function all() { return frozen.slice(); }
  function byReferenceCode(code) { return byCode.get(String(code || '').trim()) || null; }
  function mergeBackend(records) {
    if (!Array.isArray(records) || !records.length) return frozen.slice();
    const merged = new Map(frozen.map(row => [row.medicine_code, row]));
    for (const row of records) {
      if (!row || !row.medicine_code || !row.generic_name) continue;
      merged.set(row.medicine_code, Object.freeze({
        ...row,
        aliases: Object.freeze(Array.isArray(row.aliases) ? row.aliases : []),
        reference_status: row.reference_status || 'reference_candidate_unverified'
      }));
    }
    return Array.from(merged.values());
  }

  return Object.freeze({
    version: 'busho-reference-candidates-2026-12-08-v1',
    sourceBoundary: 'Reference candidates only; not an approved CGMSC master or inventory.',
    all,
    byReferenceCode,
    mergeBackend,
    count: frozen.length
  });
});
