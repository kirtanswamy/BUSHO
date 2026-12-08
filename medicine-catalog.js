(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BUSHO_MEDICINE_CATALOG=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const entries=[
  {
    "medicine_code": "CG-EDL-REF-PHC-000077",
    "generic_name": "Amlodipine",
    "strength": "5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "amlo",
      "amlodipin",
      "amlodepine"
    ],
    "hindi_label": "एम्लोडिपिन 5 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 77 · p. 50",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000082",
    "generic_name": "Telmisartan",
    "strength": "40 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "telmi"
    ],
    "hindi_label": "टेल्मिसार्टन 40 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 82 · p. 51",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000128",
    "generic_name": "Glimepiride",
    "strength": "2 mg",
    "dosage_form": "tablet",
    "default_unit": "strips",
    "category": "NCD",
    "aliases": [
      "glim",
      "glimipiride",
      "glimepride",
      "glimepirid",
      "glimeperide"
    ],
    "hindi_label": "ग्लिमेपिराइड 2 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 128 · p. 51",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-DIA-002",
    "generic_name": "Voglibose",
    "strength": null,
    "dosage_form": "tablet",
    "default_unit": "strips",
    "category": "NCD",
    "aliases": [
      "vogli",
      "voglibos",
      "vogliboze",
      "woglibose"
    ],
    "hindi_label": "वोग्लिबोज़",
    "source_reference": "Reference candidate only; not found in the supplied CG EDL 2025 PHC/SHC transcription. Verify against authorised state master.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000129",
    "generic_name": "Metformin",
    "strength": "500 mg",
    "dosage_form": "tablet",
    "default_unit": "strips",
    "category": "NCD",
    "aliases": [
      "met",
      "metformine",
      "glycomet",
      "glucophage"
    ],
    "hindi_label": "मेटफॉर्मिन 500 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 129 · p. 51",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-NCD-006",
    "generic_name": "Atenolol",
    "strength": "50 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "aten",
      "tenormin"
    ],
    "hindi_label": "एटेनोलोल 50 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-007",
    "generic_name": "Enalapril",
    "strength": "5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "enalapril"
    ],
    "hindi_label": "एनालाप्रिल 5 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-008",
    "generic_name": "Hydrochlorothiazide",
    "strength": "12.5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "hctz",
      "hydrochloro"
    ],
    "hindi_label": "हाइड्रोक्लोरोथायज़ाइड 12.5 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-009",
    "generic_name": "Losartan",
    "strength": "50 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "losar"
    ],
    "hindi_label": "लोसार्टन 50 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-010",
    "generic_name": "Gliclazide",
    "strength": "40 mg / 80 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "gliclazide"
    ],
    "hindi_label": "ग्लिक्लाज़ाइड",
    "source_reference": "Reference candidate; strength variants require authorised review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-011",
    "generic_name": "Atorvastatin",
    "strength": "10 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "atorva"
    ],
    "hindi_label": "एटोरवास्टेटिन 10 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-NCD-012",
    "generic_name": "Aspirin",
    "strength": "75 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "NCD",
    "aliases": [
      "asa",
      "ecosprin"
    ],
    "hindi_label": "एस्पिरिन 75 मि.ग्रा.",
    "source_reference": "Reference candidate; use only against the applicable authorised clinical protocol.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000016",
    "generic_name": "Paracetamol",
    "strength": "500 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "pcm",
      "para",
      "paracetamoi",
      "paracitamol",
      "parasitamol",
      "acetaminophen",
      "dolo",
      "crocin",
      "calpol"
    ],
    "hindi_label": "पैरासिटामोल 500 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 16 · p. 47",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-FEV-014",
    "generic_name": "Paracetamol",
    "strength": "650 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "pcm 650",
      "paracetamol 650"
    ],
    "hindi_label": "पैरासिटामोल 650 मि.ग्रा.",
    "source_reference": "Reference candidate; verify strength against current state catalogue.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-015",
    "generic_name": "Paracetamol",
    "strength": "125 mg / 5 ml",
    "dosage_form": "syrup",
    "default_unit": "bottles",
    "category": "Fever & Pain",
    "aliases": [
      "paracetamol syrup",
      "pcm syrup",
      "calpol syrup"
    ],
    "hindi_label": "पैरासिटामोल सिरप",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-016",
    "generic_name": "Ibuprofen",
    "strength": "400 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "ibu",
      "brufen"
    ],
    "hindi_label": "इबुप्रोफेन 400 मि.ग्रा.",
    "source_reference": "Reference candidate; clinical restrictions require protocol review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-017",
    "generic_name": "Diclofenac",
    "strength": "50 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "voveran"
    ],
    "hindi_label": "डाइक्लोफेनाक 50 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-018",
    "generic_name": "Cetirizine",
    "strength": "10 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "cetzine",
      "cetcip",
      "zyrtec"
    ],
    "hindi_label": "सेटिरिज़िन 10 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-019",
    "generic_name": "Levocetirizine",
    "strength": "5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "levo",
      "xyzal"
    ],
    "hindi_label": "लेवोसेटिरिज़िन 5 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-FEV-020",
    "generic_name": "Chlorpheniramine",
    "strength": "4 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Fever & Pain",
    "aliases": [
      "cpM",
      "chlorphenamine"
    ],
    "hindi_label": "क्लोरफेनिरामिन 4 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-RESP-021",
    "generic_name": "Salbutamol",
    "strength": "2 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Respiratory",
    "aliases": [
      "albuterol",
      "asthalin"
    ],
    "hindi_label": "साल्बुटामोल",
    "source_reference": "Reference candidate; multiple dosage forms require verification.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-RESP-022",
    "generic_name": "Montelukast",
    "strength": "10 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Respiratory",
    "aliases": [
      "montek"
    ],
    "hindi_label": "मॉन्टेलुकास्ट 10 मि.ग्रा.",
    "source_reference": "Reference candidate; verify indication/formulation mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000120",
    "generic_name": "Oral Rehydration Salts (ORS)",
    "strength": "WHO low-osmolarity sachet",
    "dosage_form": "sachet",
    "default_unit": "sachets",
    "category": "GI & ORS",
    "aliases": [
      "ors",
      "oral rehydration salts",
      "oral rehydration solution"
    ],
    "hindi_label": "ओआरएस पैकेट",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 120 · p. 50",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-GI-024",
    "generic_name": "Zinc Sulphate",
    "strength": "20 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "zinc",
      "zinc sulfate",
      "zinc sulphate"
    ],
    "hindi_label": "जिंक सल्फेट 20 मि.ग्रा.",
    "source_reference": "Reference candidate; verify source and applicable formulation.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000111",
    "generic_name": "Omeprazole",
    "strength": "20 mg",
    "dosage_form": "capsule",
    "default_unit": "capsules",
    "category": "GI & ORS",
    "aliases": [
      "omez"
    ],
    "hindi_label": "ओमेप्राज़ोल 20 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 111 · p. 49",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-GI-026",
    "generic_name": "Pantoprazole",
    "strength": "40 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "pantop",
      "pantocid"
    ],
    "hindi_label": "पैंटोप्राज़ोल 40 मि.ग्रा.",
    "source_reference": "Reference candidate; verify source and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-GI-027",
    "generic_name": "Domperidone",
    "strength": "10 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "domstal",
      "motilium"
    ],
    "hindi_label": "डॉम्पेरिडोन 10 मि.ग्रा.",
    "source_reference": "Reference candidate; verify source and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-GI-028",
    "generic_name": "Ondansetron",
    "strength": "4 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "ondem"
    ],
    "hindi_label": "ओन्डansetron 4 मि.ग्रा.",
    "source_reference": "Reference candidate; verify source and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000036",
    "generic_name": "Albendazole",
    "strength": "400 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "zentel",
      "albendazol"
    ],
    "hindi_label": "एल्बेन्डाज़ोल 400 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 36 · p. 48",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-GI-030",
    "generic_name": "Dicyclomine",
    "strength": "10 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "GI & ORS",
    "aliases": [
      "dicycloverine"
    ],
    "hindi_label": "डाइसाइक्लोमिन 10 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000038",
    "generic_name": "Amoxicillin",
    "strength": "500 mg",
    "dosage_form": "capsule",
    "default_unit": "capsules",
    "category": "Antibiotic",
    "aliases": [
      "amox",
      "mox",
      "novamox",
      "amoxicilin"
    ],
    "hindi_label": "अमॉक्सिसिलिन 500 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 38 · p. 48",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000039",
    "generic_name": "Amoxicillin + Clavulanic Acid",
    "strength": "500 mg + 125 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "amox clav",
      "amoxiclav",
      "augmentin"
    ],
    "hindi_label": "अमॉक्सिसिलिन + क्लैवुलैनिक एसिड",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 39 · p. 48",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-ABX-033",
    "generic_name": "Azithromycin",
    "strength": "500 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "azithro",
      "azitromicin",
      "azithral",
      "zithromax"
    ],
    "hindi_label": "एज़िथ्रोमाइसिन 500 मि.ग्रा.",
    "source_reference": "Reference candidate; verify state-master row and restrictions.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-ABX-034",
    "generic_name": "Cefixime",
    "strength": "200 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "cefix"
    ],
    "hindi_label": "सेफिक्सिम 200 मि.ग्रा.",
    "source_reference": "Reference candidate; verify state-master row and restrictions.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-ABX-035",
    "generic_name": "Ciprofloxacin",
    "strength": "500 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "cipro",
      "ciplox"
    ],
    "hindi_label": "सिप्रोफ्लॉक्सासिन 500 मि.ग्रा.",
    "source_reference": "Reference candidate; verify state-master row and restrictions.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-ABX-036",
    "generic_name": "Metronidazole",
    "strength": "400 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "metro",
      "flagyl"
    ],
    "hindi_label": "मेट्रोनिडाज़ोल 400 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and state-master mapping.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-ABX-037",
    "generic_name": "Doxycycline",
    "strength": "100 mg",
    "dosage_form": "capsule",
    "default_unit": "capsules",
    "category": "Antibiotic",
    "aliases": [
      "doxy",
      "doxicip"
    ],
    "hindi_label": "डॉक्सीसाइक्लिन 100 मि.ग्रा.",
    "source_reference": "Reference candidate; verify state-master row and restrictions.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-ABX-038",
    "generic_name": "Cotrimoxazole",
    "strength": "800 mg + 160 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antibiotic",
    "aliases": [
      "co-trimoxazole",
      "trimethoprim sulphamethoxazole",
      "septran"
    ],
    "hindi_label": "को-ट्रिमोक्साज़ोल",
    "source_reference": "Reference candidate; verify strength and formulation against source.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-MAL-039",
    "generic_name": "Chloroquine",
    "strength": "150 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antimalarial",
    "aliases": [
      "chloroquine phosphate"
    ],
    "hindi_label": "क्लोरोक्वीन 150 मि.ग्रा.",
    "source_reference": "Reference candidate; verify formulation and programme protocol.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-MAL-040",
    "generic_name": "Primaquine",
    "strength": "7.5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antimalarial",
    "aliases": [
      "primaquine phosphate"
    ],
    "hindi_label": "प्राइमाक्वीन 7.5 मि.ग्रा.",
    "source_reference": "Reference candidate; regimen and programme restrictions require authorised review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-MAL-041",
    "generic_name": "Artemether + Lumefantrine",
    "strength": "20 mg + 120 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Antimalarial",
    "aliases": [
      "artemether lumefantrine",
      "act lumefantrine",
      "coartem"
    ],
    "hindi_label": "आर्टीमिथर + ल्यूमिफैन्ट्रिन",
    "source_reference": "Reference candidate; strength packs and programme restrictions require review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000066",
    "generic_name": "Iron + Folic Acid (Adult)",
    "strength": "60 mg elemental iron + 500 mcg folic acid",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Maternal & Child",
    "aliases": [
      "ifa",
      "iron folic acid",
      "iron and folic acid",
      "ferrous folic"
    ],
    "hindi_label": "आयरन + फोलिक एसिड (वयस्क)",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 66 · p. 50 (adult line in source text)",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "CG-EDL-REF-PHC-000067",
    "generic_name": "Folic Acid",
    "strength": "5 mg",
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Maternal & Child",
    "aliases": [
      "folic acid",
      "folvite"
    ],
    "hindi_label": "फोलिक एसिड 5 मि.ग्रा.",
    "source_reference": "CG EDL 2025 · PHC-AAM Annexure 4 · item 67 · p. 50",
    "reference_status": "reference_only"
  },
  {
    "medicine_code": "REF-CAND-MCH-044",
    "generic_name": "Calcium + Vitamin D3",
    "strength": null,
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Maternal & Child",
    "aliases": [
      "calcium d3",
      "calcium vitamin d",
      "shelcal"
    ],
    "hindi_label": "कैल्शियम + विटामिन डी3",
    "source_reference": "Reference candidate; component strengths need verification.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-MCH-045",
    "generic_name": "Vitamin A",
    "strength": "200000 IU",
    "dosage_form": "capsule",
    "default_unit": "capsules",
    "category": "Maternal & Child",
    "aliases": [
      "vitamin a capsule"
    ],
    "hindi_label": "विटामिन ए",
    "source_reference": "Reference candidate; age/formulation and programme restrictions require review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-MCH-046",
    "generic_name": "Vitamin B-Complex",
    "strength": null,
    "dosage_form": "tablet",
    "default_unit": "tablets",
    "category": "Maternal & Child",
    "aliases": [
      "b complex",
      "becosules"
    ],
    "hindi_label": "विटामिन बी-कॉम्प्लेक्स",
    "source_reference": "Reference candidate; exact composition requires verification.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-TOP-047",
    "generic_name": "Povidone-Iodine",
    "strength": "10%",
    "dosage_form": "solution",
    "default_unit": "bottles",
    "category": "Topical & Emergency",
    "aliases": [
      "povidone iodine",
      "betadine"
    ],
    "hindi_label": "पोविडोन आयोडीन 10%",
    "source_reference": "Reference candidate; verify pack and form.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-TOP-048",
    "generic_name": "Silver Sulfadiazine",
    "strength": "1%",
    "dosage_form": "cream",
    "default_unit": "tubes",
    "category": "Topical & Emergency",
    "aliases": [
      "silver sulfadiazine cream"
    ],
    "hindi_label": "सिल्वर सल्फाडायज़ीन 1%",
    "source_reference": "Reference candidate; verify pack and form.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-TOP-049",
    "generic_name": "Clotrimazole",
    "strength": "1%",
    "dosage_form": "cream",
    "default_unit": "tubes",
    "category": "Topical & Emergency",
    "aliases": [
      "canesten"
    ],
    "hindi_label": "क्लोट्रिमाज़ोल 1%",
    "source_reference": "Reference candidate; verify pack and form.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-TOP-050",
    "generic_name": "Gentamicin",
    "strength": "0.3%",
    "dosage_form": "eye / ear drops",
    "default_unit": "bottles",
    "category": "Topical & Emergency",
    "aliases": [
      "gentamicin drops"
    ],
    "hindi_label": "जेंटामाइसिन आई/ईयर ड्रॉप्स",
    "source_reference": "Reference candidate; ocular/otic formulation and pack require review.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-IV-051",
    "generic_name": "Ringer Lactate",
    "strength": "IV solution",
    "dosage_form": "infusion",
    "default_unit": "bottles",
    "category": "Topical & Emergency",
    "aliases": [
      "rl",
      "ringer's lactate",
      "ringer lactate"
    ],
    "hindi_label": "रिंगर लैक्टेट",
    "source_reference": "Reference candidate; authorised IV fluid product reference required.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-IV-052",
    "generic_name": "Sodium Chloride",
    "strength": "0.9%",
    "dosage_form": "IV solution",
    "default_unit": "bottles",
    "category": "Topical & Emergency",
    "aliases": [
      "normal saline",
      "ns"
    ],
    "hindi_label": "सोडियम क्लोराइड 0.9%",
    "source_reference": "Reference candidate; authorised IV fluid product reference required.",
    "reference_status": "candidate_pending_review"
  },
  {
    "medicine_code": "REF-CAND-IV-053",
    "generic_name": "Dextrose + Sodium Chloride",
    "strength": "DNS IV solution",
    "dosage_form": "infusion",
    "default_unit": "bottles",
    "category": "Topical & Emergency",
    "aliases": [
      "dns",
      "dextrose normal saline"
    ],
    "hindi_label": "डेक्स्ट्रोज़ + सोडियम क्लोराइड",
    "source_reference": "Reference candidate; authorised IV fluid product reference required.",
    "reference_status": "candidate_pending_review"
  }
];
const norm=value=>String(value||'').normalize('NFKC').trim().toLocaleLowerCase().replace(/[‐‑‒–—]/g,'-').replace(/\s+/g,' ');
function searchCatalog(query,limit=12,catalog=entries){const q=norm(query);if(!q)return[];return catalog.map(row=>{const tokens=[row.generic_name,row.strength,row.dosage_form,row.medicine_code,...(row.aliases||[])].filter(Boolean).map(norm);const exact=tokens.some(x=>x===q),prefix=tokens.some(x=>x.startsWith(q)),contains=tokens.some(x=>x.includes(q));return{row,score:exact?1:prefix?.94:contains?.82:0};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.row.generic_name.localeCompare(b.row.generic_name)).slice(0,Math.max(1,Math.min(50,Number(limit)||12))).map(x=>({...x.row,match_score:x.score}));}
function getByCode(code,catalog=entries){return catalog.find(row=>row.medicine_code===String(code||''))||null;}
function mergeCatalog(remote){const byCode=new Map(entries.map(row=>[row.medicine_code,row]));(Array.isArray(remote)?remote:[]).forEach(row=>{if(row&&row.medicine_code)byCode.set(row.medicine_code,{...row,aliases:Array.isArray(row.aliases)?row.aliases:[]});});return[...byCode.values()];}
return Object.freeze({entries:Object.freeze(entries),normalize: norm,search:searchCatalog,getByCode,merge:mergeCatalog});});
