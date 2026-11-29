export type FAQCategory =
  | 'Platform & Access'
  | 'RDI & Indicators'
  | 'Reporting Issues'
  | 'Maps & Data'
  | 'Intervention Lab'
  | 'Reports & Insights'

export interface FAQItem {
  id: string
  category: FAQCategory
  question: string
  answer: string
  keywords: string[]
}

export const FAQ_CATEGORIES: FAQCategory[] = [
  'Platform & Access',
  'RDI & Indicators',
  'Reporting Issues',
  'Maps & Data',
  'Intervention Lab',
  'Reports & Insights',
]

export const FAQ_ITEMS: FAQItem[] = [
  // ── PLATFORM & ACCESS ──
  {
    id: 'faq-1',
    category: 'Platform & Access',
    question: 'What is VillagePulse?',
    answer:
      'VillagePulse is a rural development intelligence and community reporting platform designed to help users understand village development indicators, identify reported issues, compare development performance and explore hypothetical interventions.',
    keywords: ['villagepulse', 'overview', 'platform', 'rural development', 'about'],
  },
  {
    id: 'faq-2',
    category: 'Platform & Access',
    question: 'Who can use VillagePulse?',
    answer:
      'VillagePulse is designed to support village development administrators, planners, community stakeholders and users interested in understanding rural development information. Access to specific administrative features depends on the permissions configured within the platform.',
    keywords: ['users', 'roles', 'district planner', 'citizen', 'permissions', 'access'],
  },
  {
    id: 'faq-3',
    category: 'Platform & Access',
    question: 'How do I navigate the platform?',
    answer:
      'Use the navigation sidebar to access Overview, Village Development, Village Comparison, Issue Management, Community Map, Intervention Lab, FAQ & Help, Reports & Insights, Data Management and Settings, depending on your permissions.',
    keywords: ['navigation', 'sidebar', 'menu', 'pages', 'routes'],
  },
  {
    id: 'faq-4',
    category: 'Platform & Access',
    question: 'Is VillagePulse a government platform?',
    answer:
      'VillagePulse is a prototype rural development monitoring and community reporting platform. It should not be presented as an official government platform unless an authorized institutional partnership has actually been established.',
    keywords: ['government', 'official', 'prototype', 'disclaimer'],
  },

  // ── RDI & INDICATORS ──
  {
    id: 'faq-5',
    category: 'RDI & Indicators',
    question: 'What is the Rural Development Index (RDI)?',
    answer:
      'The Rural Development Index is a composite indicator designed to summarize development performance across six sectors: Water, Roads, Healthcare, Education, Sanitation and Infrastructure.',
    keywords: ['rdi', 'index', 'rural development index', 'six sectors', 'composite'],
  },
  {
    id: 'faq-6',
    category: 'RDI & Indicators',
    question: 'How is the RDI calculated?',
    answer:
      'VillagePulse calculates the prototype RDI using a transparent weighted combination of sector scores normalized to a 0–100 scale. The weights used in this prototype are illustrative and should not be interpreted as officially approved government weights.',
    keywords: ['calculate', 'calculation', 'formula', 'weights', 'score', '0-100'],
  },
  {
    id: 'faq-7',
    category: 'RDI & Indicators',
    question: 'What do the six sector scores represent?',
    answer:
      'The six sector scores summarize the available development indicators associated with Water, Roads, Healthcare, Education, Sanitation and Infrastructure. The scores depend on the data and scoring methodology used in the platform.',
    keywords: ['water', 'roads', 'healthcare', 'education', 'sanitation', 'infrastructure', 'sectors'],
  },
  {
    id: 'faq-8',
    category: 'RDI & Indicators',
    question: 'What does a low sector score mean?',
    answer:
      "A low sector score indicates comparatively weaker performance under the platform's scoring methodology. It may help identify areas that deserve further investigation, but it does not independently establish the cause of a problem.",
    keywords: ['low score', 'needs attention', 'weak', 'interpretation'],
  },
  {
    id: 'faq-9',
    category: 'RDI & Indicators',
    question: 'What happens when data is missing?',
    answer:
      'VillagePulse should identify missing indicators and display data completeness. Missing data should not silently be treated as zero. Development scores and comparisons should be interpreted in light of the available data.',
    keywords: ['missing', 'null', 'blank', 'completeness', 'incomplete', 'zero'],
  },
  {
    id: 'faq-10',
    category: 'RDI & Indicators',
    question: 'Are RDI scores official government ratings?',
    answer:
      'No. The prototype RDI methodology and illustrative weights are not official government ratings. They are intended to demonstrate transparent development monitoring and analytical capabilities.',
    keywords: ['official', 'government', 'rating', 'methodology', 'weights'],
  },

  // ── REPORTING ISSUES ──
  {
    id: 'faq-11',
    category: 'Reporting Issues',
    question: 'How can I report a village issue?',
    answer:
      'Open the issue reporting workflow, select the issue category, provide a title and description, add relevant images where supported and specify the location. Submit the report to receive a complaint reference ID where the reporting workflow is implemented.',
    keywords: ['report', 'submit', 'complaint', 'issue', 'citizen', 'reference id'],
  },
  {
    id: 'faq-12',
    category: 'Reporting Issues',
    question: 'What kinds of issues can I report?',
    answer:
      'Depending on the available reporting categories, users can report issues related to water, roads, sanitation, public infrastructure and other village development concerns.',
    keywords: ['categories', 'water', 'roads', 'sanitation', 'healthcare', 'education', 'infrastructure'],
  },
  {
    id: 'faq-13',
    category: 'Reporting Issues',
    question: 'Can I upload photographs?',
    answer:
      'The reporting workflow supports image evidence where the upload functionality is enabled. Photos should accurately represent the reported issue and avoid unnecessary personal or sensitive information.',
    keywords: ['photo', 'image', 'upload', 'evidence', 'camera'],
  },
  {
    id: 'faq-14',
    category: 'Reporting Issues',
    question: 'Can I track my submitted complaint?',
    answer:
      'If complaint tracking is enabled, users can use their complaint reference or the appropriate account interface to view the current status of their submitted issue.',
    keywords: ['track', 'status', 'my reports', 'reference id', 'vp-'],
  },
  {
    id: 'faq-15',
    category: 'Reporting Issues',
    question: 'What do the complaint statuses mean?',
    answer:
      'Submitted indicates that a report has been received. Verified indicates that it has been reviewed. Assigned indicates that responsibility has been assigned. In Progress indicates that work is underway. Resolved indicates that the report has been marked resolved. The exact workflow may depend on the features enabled in the platform.',
    keywords: ['submitted', 'verified', 'assigned', 'in progress', 'resolved', 'statuses'],
  },
  {
    id: 'faq-16',
    category: 'Reporting Issues',
    question: 'Does submitting a complaint guarantee that it will be resolved?',
    answer:
      'No. VillagePulse provides a reporting and monitoring workflow. A submitted report does not guarantee official verification, assignment, funding or resolution.',
    keywords: ['guarantee', 'resolution', 'disclaimer', 'workflow'],
  },

  // ── MAPS & DATA ──
  {
    id: 'faq-17',
    category: 'Maps & Data',
    question: 'What is the Community Map?',
    answer:
      'The Community Map visualizes reported development issues geographically. Users can explore available complaint locations, categories, statuses and geographic patterns.',
    keywords: ['community map', 'leaflet', 'openstreetmap', 'geographic', 'markers'],
  },
  {
    id: 'faq-18',
    category: 'Maps & Data',
    question: 'How are complaint locations displayed?',
    answer:
      'Complaint locations are displayed using the coordinates associated with reports where location data is available. The map may use clustering and category-based markers to make reports easier to explore.',
    keywords: ['coordinates', 'gps', 'clustering', 'markers', 'pins'],
  },
  {
    id: 'faq-19',
    category: 'Maps & Data',
    question: 'Are all locations verified?',
    answer:
      "Not necessarily. A displayed location may represent a submitted report rather than a verified location. Users should check the report's status and available verification information.",
    keywords: ['verified', 'location', 'accuracy', 'status'],
  },
  {
    id: 'faq-20',
    category: 'Maps & Data',
    question: 'Where does VillagePulse development data come from?',
    answer:
      'VillagePulse can use structured development indicators, supplied datasets, field-survey information and other appropriate sources. The source and date of available data should be displayed where possible. Prototype data must be clearly labelled as sample or simulated.',
    keywords: ['data source', 'survey', 'simulated', 'sample', 'database'],
  },

  // ── INTERVENTION LAB ──
  {
    id: 'faq-21',
    category: 'Intervention Lab',
    question: 'What is the Intervention Lab?',
    answer:
      'The Intervention Lab allows users to explore hypothetical changes to village development sector scores and observe how those changes affect the calculated RDI.',
    keywords: ['intervention lab', 'simulator', 'sliders', 'hypothetical', 'scenario'],
  },
  {
    id: 'faq-22',
    category: 'Intervention Lab',
    question: 'Does the Intervention Lab predict real development outcomes?',
    answer:
      "No. The Intervention Lab performs mathematical scenario analysis using the platform's scoring formula. It does not predict actual project outcomes, costs, implementation success or real-world impact.",
    keywords: ['predict', 'forecast', 'mathematical', 'scenario analysis'],
  },
  {
    id: 'faq-23',
    category: 'Intervention Lab',
    question: 'Can I reset a scenario?',
    answer:
      'Users can return to the original baseline values using the Reset to Baseline functionality where enabled.',
    keywords: ['reset', 'baseline', 'undo', 'sliders'],
  },
  {
    id: 'faq-24',
    category: 'Intervention Lab',
    question: 'How should I interpret a scenario improvement?',
    answer:
      "A scenario improvement represents a mathematical change in the selected indicators under the prototype's scoring methodology. It should not be interpreted as a guaranteed real-world improvement.",
    keywords: ['interpret', 'improvement', 'delta', 'score'],
  },

  // ── REPORTS & INSIGHTS ──
  {
    id: 'faq-25',
    category: 'Reports & Insights',
    question: 'What can I find in Reports & Insights?',
    answer:
      'Reports & Insights may provide village development summaries, sector analysis, complaint summaries, village comparisons and scenario reports, depending on the reporting features implemented.',
    keywords: ['reports', 'insights', 'summary', 'analysis'],
  },
  {
    id: 'faq-26',
    category: 'Reports & Insights',
    question: 'Can I export reports?',
    answer:
      'Report export options depend on the export functionality enabled in the platform. Where supported, users may export available reports or datasets in the provided formats.',
    keywords: ['export', 'csv', 'pdf', 'download', 'print'],
  },
  {
    id: 'faq-27',
    category: 'Reports & Insights',
    question: 'Are reports based on real government data?',
    answer:
      'Reports use the data available in VillagePulse. In the prototype, some data may be simulated or illustrative. Users should check the displayed source and data completeness before interpreting report findings.',
    keywords: ['government data', 'simulated', 'illustrative', 'completeness'],
  },
  {
    id: 'faq-28',
    category: 'Reports & Insights',
    question: 'How should I interpret the insights?',
    answer:
      'Insights are intended to support exploration and decision-making. They should be reviewed alongside the underlying data, source information and limitations. They do not replace professional assessments or official administrative decisions.',
    keywords: ['interpret', 'insights', 'limitations', 'decisions'],
  },
]

export interface QuickGuide {
  id: string
  title: string
  subtitle: string
  route: string
  routeLabel: string
  steps: string[]
}

export const QUICK_GUIDES: QuickGuide[] = [
  {
    id: 'guide-overview',
    title: 'Platform Overview',
    subtitle: 'A quick tour of VillagePulse',
    route: '/dashboard',
    routeLabel: 'Open Overview Dashboard',
    steps: [
      'Use the left forest-green sidebar to switch between Overview, Village Development, Comparison, Issues, Community Map, Intervention Lab, FAQ & Help, and Reports.',
      'Check the top Rural Development Index (RDI) card and Data Completeness badge to understand how much of the 6-sector survey is populated.',
      'Review Community Issue Signals and Recent Complaints to spot urgent citizen reports.',
    ],
  },
  {
    id: 'guide-rdi',
    title: 'Understanding RDI',
    subtitle: 'How sector scores and RDI work',
    route: '/development',
    routeLabel: 'Open Village Development',
    steps: [
      'Six core sectors (Water, Roads, Healthcare, Education, Sanitation, Infrastructure) are each scored from 0 to 100 based on survey ratios.',
      'Missing or unrecorded sectors remain null and are never silently treated as 0.',
      'The prototype RDI combines available sector scores using transparent illustrative weights.',
    ],
  },
  {
    id: 'guide-report',
    title: 'Reporting an Issue',
    subtitle: 'Step-by-step complaint guide',
    route: '/report',
    routeLabel: 'Open Citizen Reporting Portal',
    steps: [
      'Select an issue category (Water, Roads, Healthcare, Education, Sanitation, or Infrastructure).',
      'Enter the village name, a clear issue title, description, and optional photo evidence.',
      'Pinpoint the location via GPS or ward landmark, review your summary, and submit to receive a tracking ID.',
    ],
  },
  {
    id: 'guide-compare',
    title: 'Comparing Villages',
    subtitle: 'How to use village comparisons',
    route: '/comparison',
    routeLabel: 'Open Village Comparison',
    steps: [
      'Select up to 3 villages using the removable village pills and "+ Add Village" control.',
      'Compare overall RDI bars, single-sector rankings, and the multi-village radar profile side by side.',
      'Inspect Data Completeness bars before drawing conclusions across villages.',
    ],
  },
  {
    id: 'guide-lab',
    title: 'Using Intervention Lab',
    subtitle: 'Understanding scenario analysis',
    route: '/intervention',
    routeLabel: 'Open Intervention Lab',
    steps: [
      'Adjust any of the 6 sector sliders on the left to test hypothetical score changes.',
      'Observe the live recalculated Scenario RDI, net delta, and Sector-wise Impact chart.',
      'Remember: this is mathematical scenario analysis using the scoring formula, not a predictive forecast.',
    ],
  },
]
