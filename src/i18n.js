// UI and voice strings. Every visible word goes through here (CONTRIBUTING: never hard-code English).
// Translations are first drafts: native-speaker review is needed before release.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PictureRoutineI18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LANGS = {
    en: {
      name: 'English', speech: 'en-IN',
      appTitle: 'Picture Routine', now: 'Now', next: 'Next', later: 'Later', none: 'Nothing',
      nothingNow: 'Nothing has started yet', start: 'Start', back: 'Back',
      steps: 'Steps', stepsDone: 'steps done', allDone: 'All done. Well done!',
      timer: 'Timer', minutes: 'minutes', startTimer: 'Start timer', timeUp: 'Time is up',
      changed: 'Plan changed', changedNote: 'Something is different today', markChanged: 'Mark as changed',
      clearChanged: 'Clear change', changeNote: 'What changed? (short)', print: 'Print schedule',
      edit: 'Edit routine', done: 'Done', addBlock: 'Add a block', addStep: 'Add a step',
      blockTitle: 'Title', blockTime: 'Start time (HH:MM)', removeBlock: 'Remove', remove: 'Remove',
      stepText: 'Step', invalidTime: 'Enter the time as HH:MM', needTitle: 'Enter a title',
      speak: 'Read aloud', picture: 'Photo', addPhoto: 'Add photo', noPhoto: 'No photo',
      language: 'Language', routineName: 'Routine name', demoName: 'Morning routine',
      tooBig: 'That photo is too large. Choose a smaller one.'
    },
    hi: {
      name: 'हिन्दी', speech: 'hi-IN',
      appTitle: 'चित्र दिनचर्या', now: 'अभी', next: 'अगला', later: 'बाद में', none: 'कुछ नहीं',
      nothingNow: 'अभी तक कुछ शुरू नहीं हुआ', start: 'शुरू करें', back: 'वापस',
      steps: 'चरण', stepsDone: 'चरण पूरे', allDone: 'सब हो गया। शाबाश!',
      timer: 'टाइमर', minutes: 'मिनट', startTimer: 'टाइमर शुरू करें', timeUp: 'समय खत्म',
      changed: 'योजना बदली', changedNote: 'आज कुछ अलग है', markChanged: 'बदलाव के रूप में चिह्नित करें',
      clearChanged: 'बदलाव हटाएं', changeNote: 'क्या बदला? (छोटा लिखें)', print: 'कार्यक्रम छापें',
      edit: 'दिनचर्या बदलें', done: 'हो गया', addBlock: 'नया समय जोड़ें', addStep: 'चरण जोड़ें',
      blockTitle: 'शीर्षक', blockTime: 'शुरू का समय (HH:MM)', removeBlock: 'हटाएं', remove: 'हटाएं',
      stepText: 'चरण', invalidTime: 'समय HH:MM में लिखें', needTitle: 'शीर्षक लिखें',
      speak: 'सुनें', picture: 'फोटो', addPhoto: 'फोटो जोड़ें', noPhoto: 'कोई फोटो नहीं',
      language: 'भाषा', routineName: 'दिनचर्या का नाम', demoName: 'सुबह की दिनचर्या',
      tooBig: 'यह फोटो बहुत बड़ी है। छोटी फोटो चुनें।'
    },
    ta: {
      name: 'தமிழ்', speech: 'ta-IN',
      appTitle: 'படத் தினசரி', now: 'இப்போது', next: 'அடுத்து', later: 'பிறகு', none: 'எதுவும் இல்லை',
      nothingNow: 'இன்னும் எதுவும் தொடங்கவில்லை', start: 'தொடங்கு', back: 'பின்',
      steps: 'படிகள்', stepsDone: 'படிகள் முடிந்தன', allDone: 'எல்லாம் முடிந்தது. சபாஷ்!',
      timer: 'நேரம்', minutes: 'நிமிடங்கள்', startTimer: 'நேரத்தைத் தொடங்கு', timeUp: 'நேரம் முடிந்தது',
      changed: 'திட்டம் மாறியது', changedNote: 'இன்று ஏதோ வித்தியாசம்', markChanged: 'மாற்றமாகக் குறி',
      clearChanged: 'மாற்றத்தை நீக்கு', changeNote: 'என்ன மாறியது? (சுருக்கமாக)', print: 'அட்டவணையை அச்சிடு',
      edit: 'தினசரியைத் திருத்து', done: 'முடிந்தது', addBlock: 'நேரம் சேர்', addStep: 'படி சேர்',
      blockTitle: 'தலைப்பு', blockTime: 'தொடக்க நேரம் (HH:MM)', removeBlock: 'நீக்கு', remove: 'நீக்கு',
      stepText: 'படி', invalidTime: 'நேரத்தை HH:MM என எழுதவும்', needTitle: 'தலைப்பு எழுதவும்',
      speak: 'உரக்கப் படி', picture: 'படம்', addPhoto: 'படம் சேர்', noPhoto: 'படம் இல்லை',
      language: 'மொழி', routineName: 'தினசரியின் பெயர்', demoName: 'காலை தினசரி',
      tooBig: 'இந்தப் படம் மிகப் பெரியது. சிறிய படத்தைத் தேர்ந்தெடுக்கவும்.'
    },
    te: {
      name: 'తెలుగు', speech: 'te-IN',
      appTitle: 'చిత్ర దినచర్య', now: 'ఇప్పుడు', next: 'తర్వాత', later: 'తరువాత', none: 'ఏమీ లేదు',
      nothingNow: 'ఇంకా ఏదీ మొదలు కాలేదు', start: 'ప్రారంభించు', back: 'వెనక్కి',
      steps: 'దశలు', stepsDone: 'దశలు పూర్తయ్యాయి', allDone: 'అన్నీ పూర్తయ్యాయి. భేష్!',
      timer: 'టైమర్', minutes: 'నిమిషాలు', startTimer: 'టైమర్ ప్రారంభించు', timeUp: 'సమయం ముగిసింది',
      changed: 'ప్రణాళిక మారింది', changedNote: 'ఈరోజు ఏదో తేడాగా ఉంది', markChanged: 'మార్పుగా గుర్తించు',
      clearChanged: 'మార్పును తొలగించు', changeNote: 'ఏమి మారింది? (క్లుప్తంగా)', print: 'షెడ్యూల్ ముద్రించు',
      edit: 'దినచర్యను సవరించు', done: 'అయింది', addBlock: 'సమయం జోడించు', addStep: 'దశ జోడించు',
      blockTitle: 'శీర్షిక', blockTime: 'ప్రారంభ సమయం (HH:MM)', removeBlock: 'తీసివేయి', remove: 'తీసివేయి',
      stepText: 'దశ', invalidTime: 'సమయాన్ని HH:MM గా రాయండి', needTitle: 'శీర్షిక రాయండి',
      speak: 'బిగ్గరగా చదువు', picture: 'ఫోటో', addPhoto: 'ఫోటో జోడించు', noPhoto: 'ఫోటో లేదు',
      language: 'భాష', routineName: 'దినచర్య పేరు', demoName: 'ఉదయపు దినచర్య',
      tooBig: 'ఈ ఫోటో చాలా పెద్దది. చిన్న ఫోటో ఎంచుకోండి.'
    },
    bn: {
      name: 'বাংলা', speech: 'bn-IN',
      appTitle: 'ছবির রুটিন', now: 'এখন', next: 'পরের', later: 'পরে', none: 'কিছু নেই',
      nothingNow: 'এখনও কিছু শুরু হয়নি', start: 'শুরু করুন', back: 'ফিরে যান',
      steps: 'ধাপ', stepsDone: 'ধাপ সম্পন্ন', allDone: 'সব শেষ। দারুণ!',
      timer: 'টাইমার', minutes: 'মিনিট', startTimer: 'টাইমার শুরু করুন', timeUp: 'সময় শেষ',
      changed: 'পরিকল্পনা বদলেছে', changedNote: 'আজ কিছু আলাদা', markChanged: 'বদল হিসেবে চিহ্নিত করুন',
      clearChanged: 'বদল মুছুন', changeNote: 'কী বদলেছে? (সংক্ষেপে)', print: 'সময়সূচি ছাপান',
      edit: 'রুটিন সম্পাদনা', done: 'হয়ে গেছে', addBlock: 'সময় যোগ করুন', addStep: 'ধাপ যোগ করুন',
      blockTitle: 'শিরোনাম', blockTime: 'শুরুর সময় (HH:MM)', removeBlock: 'সরান', remove: 'সরান',
      stepText: 'ধাপ', invalidTime: 'সময় HH:MM ফরম্যাটে লিখুন', needTitle: 'শিরোনাম লিখুন',
      speak: 'জোরে পড়ুন', picture: 'ছবি', addPhoto: 'ছবি যোগ করুন', noPhoto: 'কোনো ছবি নেই',
      language: 'ভাষা', routineName: 'রুটিনের নাম', demoName: 'সকালের রুটিন',
      tooBig: 'এই ছবিটি খুব বড়। ছোট ছবি বেছে নিন।'
    },
    mr: {
      name: 'मराठी', speech: 'mr-IN',
      appTitle: 'चित्र दिनचर्या', now: 'आता', next: 'पुढे', later: 'नंतर', none: 'काही नाही',
      nothingNow: 'अजून काही सुरू झालेले नाही', start: 'सुरू करा', back: 'मागे',
      steps: 'पायऱ्या', stepsDone: 'पायऱ्या पूर्ण', allDone: 'सर्व पूर्ण. शाबास!',
      timer: 'टाइमर', minutes: 'मिनिटे', startTimer: 'टाइमर सुरू करा', timeUp: 'वेळ संपली',
      changed: 'योजना बदलली', changedNote: 'आज काहीतरी वेगळे आहे', markChanged: 'बदल म्हणून चिन्हांकित करा',
      clearChanged: 'बदल काढा', changeNote: 'काय बदलले? (थोडक्यात)', print: 'वेळापत्रक छापा',
      edit: 'दिनचर्या बदला', done: 'झाले', addBlock: 'वेळ जोडा', addStep: 'पायरी जोडा',
      blockTitle: 'शीर्षक', blockTime: 'सुरुवातीची वेळ (HH:MM)', removeBlock: 'काढा', remove: 'काढा',
      stepText: 'पायरी', invalidTime: 'वेळ HH:MM असा लिहा', needTitle: 'शीर्षक लिहा',
      speak: 'मोठ्याने वाचा', picture: 'फोटो', addPhoto: 'फोटो जोडा', noPhoto: 'फोटो नाही',
      language: 'भाषा', routineName: 'दिनचर्येचे नाव', demoName: 'सकाळची दिनचर्या',
      tooBig: 'हा फोटो खूप मोठा आहे. लहान फोटो निवडा.'
    }
  };

  function get(lang) {
    return LANGS[lang] || LANGS.en;
  }

  function t(lang, key) {
    const table = get(lang);
    return table[key] !== undefined ? table[key] : LANGS.en[key];
  }

  return { LANGS: LANGS, get: get, t: t };
});
