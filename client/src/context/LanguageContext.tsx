import React, { createContext, useContext, useState } from 'react';

export type LanguageCode = 'en' | 'hi' | 'as' | 'bn' | 'kha' | 'miz' | 'mni' | 'ne';

export interface LanguageInfo {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  coverage: 'full' | 'partial';
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', coverage: 'full' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', coverage: 'full' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া', coverage: 'partial' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', coverage: 'partial' },
  { code: 'kha', label: 'Khasi', nativeLabel: 'Khasi', coverage: 'partial' },
  { code: 'miz', label: 'Mizo', nativeLabel: 'Mizo', coverage: 'partial' },
  { code: 'mni', label: 'Manipuri', nativeLabel: 'মৈতৈলোন্', coverage: 'partial' },
  { code: 'ne', label: 'Nepali', nativeLabel: 'नेपाली', coverage: 'partial' }
];

const translations: Record<LanguageCode, Record<string, string>> = {
  en: {
    appTitle: 'TERRAVION AI',
    appTagline: 'Predict Earlier. Protect Better.',
    subtitle: 'Geospatial AI & Disaster Intelligence Platform (Research Prototype)',
    launchDashboard: 'Launch Command Center',
    exploreRiskZones: 'Explore Risk Map',
    runSimulation: 'Run Interactive Simulation',
    dashboard: 'Command Center',
    liveMap: '3D & 2D GIS Twin',
    dataIntegration: 'Data Sources & Status',
    aiPredictions: 'What-If Simulation Lab',
    offlineSync: 'Offline Sync Queue',
    rainfallWeather: 'Weather Intelligence',
    sensorMonitoring: 'Sensor Lab & Telemetry',
    landslideReports: 'Incident Reporting',
    incidentManagement: 'Incident Review Queue',
    roadConnectivity: 'Roads & Infrastructure',
    alerts: 'Alerts & Draft Review',
    emergencyResponse: 'Emergency Coordination',
    analytics: 'Geospatial Analytics',
    apiHealth: 'System Health & Modes',
    architecture: 'System Architecture',
    userManagement: 'Access & RBAC',
    logout: 'Sign Out',
    login: 'Sign In',
    activeHighRiskZones: 'Elevated Risk Sectors',
    criticalAlerts: 'Active Advisories',
    monitoredSensors: 'Telemetry Nodes',
    affectedRoads: 'Disrupted Corridors',
    rainfallRiskIndex: 'Precipitation Index',
    aiPredictionConfidence: 'Model Reliability',
    whyAtRisk: 'Inspect Risk Attribution',
    runAiPrediction: 'Run Simulation',
    submitReport: 'Submit Field Report',
    offlineMode: 'Offline Cache Mode',
    onlineMode: 'Backend Connected',
    searchPlaceholder: 'Search zones, districts, corridors, sensors (Ctrl+K)...',
    alertBanner: 'Research Prototype Notice: Simulated and open-meteorological feeds active. Critical advisories require authorized officer review before publication.',
    partialLangNotice: 'Partial UI translation: Critical emergency wording requires verified translation and officer review.'
  },
  hi: {
    appTitle: 'टेरावियन एआई (TERRAVION AI)',
    appTagline: 'पहले अनुमान लगाएं। बेहतर सुरक्षा करें।',
    subtitle: 'भू-स्थानिक एआई और आपदा इंटेलिजेंस प्लेटफ़ॉर्म (शोध प्रोटोटाइप)',
    launchDashboard: 'कमांड सेंटर खोलें',
    exploreRiskZones: 'जोखिम मानचित्र देखें',
    runSimulation: 'इंटरैक्टिव सिमुलेशन चलाएं',
    dashboard: 'कमांड सेंटर',
    liveMap: '3D और 2D जीआईएस ट्विन',
    dataIntegration: 'डेटा स्रोत और स्थिति',
    aiPredictions: 'सिमुलेशन प्रयोगशाला',
    offlineSync: 'ऑफ़लाइन सिंक कतार',
    rainfallWeather: 'मौसम और वर्षा खुफिया',
    sensorMonitoring: 'सेंसर लैब और टेलीमेट्री',
    landslideReports: 'घटना रिपोर्टिंग',
    incidentManagement: 'घटना समीक्षा कतार',
    roadConnectivity: 'सड़क व बुनियादी ढांचा',
    alerts: 'चेतावनी व ड्राफ्ट समीक्षा',
    emergencyResponse: 'आपातकालीन समन्वय',
    analytics: 'भू-स्थानिक विश्लेषण',
    apiHealth: 'सिस्टम स्वास्थ्य व मोड',
    architecture: 'सिस्टम आर्किटेक्चर',
    userManagement: 'पहुंच और आरबीएसी',
    logout: 'साइन आउट',
    login: 'साइन इन',
    activeHighRiskZones: 'उच्च जोखिम क्षेत्र',
    criticalAlerts: 'सक्रिय चेतावनियाँ',
    monitoredSensors: 'सेंसर नोड्स',
    affectedRoads: 'बाधित मार्ग',
    rainfallRiskIndex: 'वर्षा सूचकांक',
    aiPredictionConfidence: 'मॉडल विश्वसनीयता',
    whyAtRisk: 'जोखिम विश्लेषण देखें',
    runAiPrediction: 'सिमुलेशन चलाएं',
    submitReport: 'रिपोर्ट दर्ज करें',
    offlineMode: 'ऑफ़लाइन कैश मोड',
    onlineMode: 'बैकएंड कनेक्टेड',
    searchPlaceholder: 'क्षेत्र, जिला, राजमार्ग या सेंसर खोजें (Ctrl+K)...',
    alertBanner: 'शोध प्रोटोटाइप सूचना: ओपन-मौसम और डेमो डेटा सक्रिय। किसी भी आधिकारिक चेतावनी के प्रकाशन से पहले अधिकारी की समीक्षा अनिवार्य है।',
    partialLangNotice: 'आंशिक अनुवाद: आपातकालीन चेतावनियों के लिए सत्यापित अनुवाद और अधिकारी समीक्षा आवश्यक है।'
  },
  as: {
    appTitle: 'TERRAVION AI',
    appTagline: 'আগতিয়া অনুমান। সুৰক্ষিত ভৱিষ্যৎ।',
    launchDashboard: 'কমাণ্ড চেণ্টাৰ খোলক',
    exploreRiskZones: 'জিআইএছ মানচিত্ৰ',
    dashboard: 'কমাণ্ড চেণ্টাৰ',
    liveMap: '3D আৰু 2D জিআইএছ',
    aiPredictions: 'চিমুলেচন লেব',
    alerts: 'সতৰ্কবাৰ্তা',
    alertBanner: 'গৱেষণা প্ৰটোটাইপ: আনুষ্ঠানিক সতৰ্কবাৰ্তা প্ৰকাশৰ পূৰ্বে বিষয়াৰ পৰ্যালোচনা আৱশ্যক।',
    partialLangNotice: 'আংশিক অসমীয়া অনুবাদ সক্ৰিয়। গুৰুত্বপূৰ্ণ বাৰ্তাৰ বাবে বিষয়াৰ অনুমোদন আৱশ্যক।'
  },
  bn: {
    appTitle: 'TERRAVION AI',
    appTagline: 'আগেই পূর্বাভাস, আরও সুরক্ষা।',
    launchDashboard: 'কমান্ড সেন্টার খুলুন',
    exploreRiskZones: 'ঝুঁকি মানচিত্র',
    dashboard: 'কমান্ড সেন্টার',
    liveMap: '3D ও 2D জিআইএস',
    aiPredictions: 'সিমুলেশন ল্যাব',
    alerts: 'সতর্কবার্তা',
    alertBanner: 'গবেষণা প্রোটোটাইপ: যেকোনো সরকারি সতর্কবার্তা প্রকাশের আগে কর্মকর্তার যাচাই প্রয়োজন।',
    partialLangNotice: 'আংশিক বাংলা অনুবাদ সক্রিয়। জরুরি বার্তার জন্য যাচাইকৃত অনুবাদ ও অনুমোদন প্রয়োজন।'
  },
  kha: {
    appTitle: 'TERRAVION AI',
    appTagline: 'Predict Earlier. Protect Better.',
    launchDashboard: 'Plie Command Center',
    dashboard: 'Command Center',
    liveMap: 'GIS Map Jingma',
    alerts: 'Jingpynbna',
    partialLangNotice: 'Partial Khasi UI labels. Critical alerts require verified translation and officer review.'
  },
  miz: {
    appTitle: 'TERRAVION AI',
    appTagline: 'Predict Earlier. Protect Better.',
    launchDashboard: 'Command Center Hawng Rawh',
    dashboard: 'Command Center',
    liveMap: 'GIS Leimin Map',
    alerts: 'Vanhriattirna',
    partialLangNotice: 'Partial Mizo UI labels. Critical alerts require verified translation and officer review.'
  },
  mni: {
    appTitle: 'TERRAVION AI',
    appTagline: 'Predict Earlier. Protect Better.',
    launchDashboard: 'কমান্ড সেন্তর হাংদোকউ',
    dashboard: 'কমান্ড সেন্তর',
    liveMap: 'জিআইএস মেপ',
    alerts: 'চেকশিন ৱার্নিং',
    partialLangNotice: 'Partial Manipuri UI labels. Critical alerts require verified translation and officer review.'
  },
  ne: {
    appTitle: 'TERRAVION AI',
    appTagline: 'पहिले नै अनुमान, अझ राम्रो सुरक्षा।',
    launchDashboard: 'कमान्ड सेन्टर खोल्नुहोस्',
    dashboard: 'कमान्ड सेन्टर',
    liveMap: '३डी र २डी जीआईएस नक्सा',
    aiPredictions: 'सिमुलेसन ल्याब',
    alerts: 'सूचना तथा चेतावनी',
    alertBanner: 'अनुसन्धान प्रोटोटाइप सूचना: आधिकारिक चेतावनी जारी गर्नुअघि अधिकृतको समीक्षा आवश्यक छ।',
    partialLangNotice: 'आंशिक नेपाली अनुवाद सक्रिय। आपत्कालीन सूचनाको लागि प्रमाणित अनुवाद आवश्यक छ।'
  }
};

interface LanguageContextType {
  language: LanguageCode;
  languageInfo: LanguageInfo;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('terravion_language') as LanguageCode | null;
      if (saved && SUPPORTED_LANGUAGES.some(l => l.code === saved)) return saved;
    }
    return 'en';
  });

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('terravion_language', lang);
    }
  };

  const languageInfo = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  const t = (key: string): string => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, languageInfo, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
