import type { FieldDef, SectionDef } from "./types";

// ============================================================================
// Reusable domain option lists (sourced from the real RTAM / Cyberabad form)
// ============================================================================

export const YES_NO = ["Yes", "No"];

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const POLICE_STATIONS = [
  "ALLAPUR",
  "AMEENPUR",
  "BACHUPALLY",
  "BALANAGAR",
  "BOLLARAM",
  "CHANDANAGAR",
  "DUNDIGAL",
  "GACHIBOWLI",
  "GENOME VALLEY",
  "JAGADGIRIGUTTA",
  "JEEDIMETLA",
  "KOLLUR",
  "KPHB",
  "KUKATPALLY",
  "MADHAPUR",
  "MEDCHAL",
  "MIYAPUR",
  "NARSINGI",
  "PATANCHERU",
  "PET BASHEERABAD",
  "RAIDURGAM",
  "RC PURAM",
  "SURARAM",
];

/**
 * Traffic PS / L&O / Traffic zone-division mapping, sourced from
 * Traffic_PS_Mapping.xlsx. Keyed by "Name of the Police Station".
 * Auto-fills the corresponding Case Identification fields when a
 * police station is selected on the report form.
 */
export interface TrafficPSMapping {
  trafficPS: string;
  loZone: string;
  loDivision: string;
  trafficDivision: string;
  trafficZone: string;
  district: string;
}

export const TRAFFIC_PS_MAPPING: Record<string, TrafficPSMapping> = {
  "ALLAPUR": { trafficPS: "KUKATPALLY TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP BALANAGAR", trafficDivision: "KUKATPALLY TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "AMEENPUR": { trafficPS: "RC PURAM TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP RC PURAM", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Sangareddy" },
  "BACHUPALLY": { trafficPS: "MIYAPUR TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP QUTHBULLAPUR", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Rangareddy" },
  "BALANAGAR": { trafficPS: "BALANAGAR TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP BALANAGAR", trafficDivision: "KUKATPALLY TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "BOLLARAM": { trafficPS: "MIYAPUR TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP RC PURAM", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Sangareddy" },
  "CHANDANAGAR": { trafficPS: "RC PURAM TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP RC PURAM", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Rangareddy" },
  "DUNDIGAL": { trafficPS: "JEEDIMETLA TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP MEDCHAL", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "GACHIBOWLI": { trafficPS: "GACHIBOWLI TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP NARSINGI", trafficDivision: "MADHAPUR TR.DIV", trafficZone: "TR.I ZONE", district: "Rangareddy" },
  "GENOME VALLEY": { trafficPS: "MEDCHAL TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP MEDCHAL", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "JAGADGIRIGUTTA": { trafficPS: "BALANAGAR TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP QUTHBULLAPUR", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "JEEDIMETLA": { trafficPS: "JEEDIMETLA TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP QUTHBULLAPUR", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "KOLLUR": { trafficPS: "KOLLUR TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP NARSINGI", trafficDivision: "MADHAPUR TR.DIV", trafficZone: "TR.I ZONE", district: "Sangareddy" },
  "KPHB": { trafficPS: "KPHB TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP KPHB", trafficDivision: "KUKATPALLY TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "KUKATPALLY": { trafficPS: "KUKATPALLY TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP BALANAGAR", trafficDivision: "KUKATPALLY TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "MADHAPUR": { trafficPS: "MADHAPUR TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP MADHAPUR", trafficDivision: "MADHAPUR TR.DIV", trafficZone: "TR.I ZONE", district: "Rangareddy" },
  "MEDCHAL": { trafficPS: "MEDCHAL TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP MEDCHAL", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "MIYAPUR": { trafficPS: "MIYAPUR TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP KPHB", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Rangareddy" },
  "NARSINGI": { trafficPS: "NARSINGI TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP NARSINGI", trafficDivision: "MADHAPUR TR.DIV", trafficZone: "TR.I ZONE", district: "Rangareddy" },
  "PATANCHERU": { trafficPS: "PATANCHARU TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP RC PURAM", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Sangareddy" },
  "PET BASHEERABAD": { trafficPS: "MEDCHAL TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP MEDCHAL", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
  "RAIDURGAM": { trafficPS: "RAIDURGAM TR", loZone: "KUKATPALLY ZONE", loDivision: "ACP MADHAPUR", trafficDivision: "MADHAPUR TR.DIV", trafficZone: "TR.I ZONE", district: "Rangareddy" },
  "RC PURAM": { trafficPS: "RC PURAM TR", loZone: "SERILINGAMPALLY ZONE", loDivision: "ACP RC PURAM", trafficDivision: "MIYAPUR TR.DIV", trafficZone: "TR.II ZONE", district: "Sangareddy" },
  "SURARAM": { trafficPS: "JEEDIMETLA TR", loZone: "QUTHBULLAPUR ZONE", loDivision: "ACP QUTHBULLAPUR", trafficDivision: "JEEDIMETLA TR.DIV", trafficZone: "TR.II ZONE", district: "Medchal-Malkajgiri" },
};

export const LO_DIVISIONS = [
  "ACP RC PURAM",
  "ACP NARSINGI",
  "ACP KPHB",
  "ACP BALANAGAR",
  "ACP MADHAPUR",
  "ACP MEDCHAL",
  "ACP QUTHBULLAPUR",
];

// Reverse-derived from TRAFFIC_PS_MAPPING: which police stations fall
// under each Law & Order Division. Drives the Police Station dropdown
// filter once a division is selected in Section 1.
export const STATIONS_BY_LO_DIVISION: Record<string, string[]> = {
  "ACP RC PURAM": ["AMEENPUR", "BOLLARAM", "CHANDANAGAR", "PATANCHERU", "RC PURAM"],
  "ACP NARSINGI": ["GACHIBOWLI", "KOLLUR", "NARSINGI"],
  "ACP KPHB": ["KPHB", "MIYAPUR"],
  "ACP BALANAGAR": ["ALLAPUR", "BALANAGAR", "KUKATPALLY"],
  "ACP MADHAPUR": ["MADHAPUR", "RAIDURGAM"],
  "ACP MEDCHAL": ["DUNDIGAL", "GENOME VALLEY", "MEDCHAL", "PET BASHEERABAD"],
  "ACP QUTHBULLAPUR": ["BACHUPALLY", "JAGADGIRIGUTTA", "JEEDIMETLA", "SURARAM"],
};

export const SECTIONS_OF_LAW = ["125", "125(a)", "125(b)", "106(1)", "281"];

/** Auto-fill "Head of Crime" from the selected section of law. */
export const SECTION_LAW_TO_HEAD: Record<string, string> = {
  "125": "Minor Injury",
  "125(a)": "Minor Injury",
  "125(b)": "Grievous Injury",
  "106(1)": "Fatal Road Accident",
  "281": "Non-Injury",
};

/** Auto-derive accident type (drives dashboard metrics) from section of law. */
export const SECTION_LAW_TO_ACCIDENT_TYPE: Record<string, string> = {
  "125": "Non-Fatal",
  "125(a)": "Non-Fatal",
  "125(b)": "Non-Fatal",
  "106(1)": "Fatal",
  "281": "Non-Injury",
};

/** Dropdown options for "Head of Crime" (auto-selected from Section of Law, editable). */
export const HEAD_OF_CRIME_OPTIONS = Array.from(
  new Set(Object.values(SECTION_LAW_TO_HEAD))
);

/**
 * Preset options for the DD Reading / Viscera / Blood Sample dropdowns
 * (Sections 4 & 5). Selecting "mg/100ml" prompts for a numeric reading and
 * stores it as "<number>mg/100ml".
 */
export const DD_READING_OPTIONS = ["Conducted", "Not Conducted", "mg/100ml"];

export const ACCIDENT_TYPES = ["Fatal", "Non-Fatal", "Property Damage", "Non-Injury"];

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const TIME_GROUPS = [
  "'A'  06:00 to 09:00",
  "'B'  09:00 to 12:00",
  "'C'  12:00 to 15:00",
  "'D'  15:00 to 18:00",
  "'E'  18:00 to 21:00",
  "'F'  21:00 to 24:00",
  "'G'  00:00 to 03:00",
  "'H'  03:00 to 06:00",
];

export const LOCATION_TYPES = [
  "RESIDENTIAL AREA",
  "INSTITUTIONAL AREA",
  "MARKET / COMMERCIAL AREA",
  "OPEN AREA",
  "OTHER (SPECIFY)",
];

export const ROAD_TYPES = [
  "State Highway (SH)",
  "Outer Ring Road (ORR)",
  "ORR Service Road",
  "Major Road",
  "Local Road",
  "Other Road",
  "NH-44 (MEDCHAL ROAD)",
  "NH-65 (MUMBAI ROAD)",
  "NH-163 (CHEVELLA ROAD)",
  "NH-765D (MEDAK)",
];

export const ROAD_DEPARTMENTS = [
  "CMC",
  "MMC",
  "CRMP",
  "R & B",
  "HMDA",
  "HGCL",
  "MUNICIPALITY",
  "TGIIC",
  "GP (PANCHAYAT RAJ ROAD)",
  "SRDP",
  "GMR",
  "NHAI",
  "NHR&B",
  "OTHER ROAD (AGENCY WISE)",
];

export const ROAD_FEATURES = [
  "STRAIGHT ROAD",
  "CURVED ROAD",
  "BRIDGE",
  "CULVERT",
  "STEEP GRADE",
  "FLYOVER",
  "ONGOING ROAD WORKS / UNDER CONSTRUCTION",
  "OTHER (SPECIFY)",
];

export const JUNCTION_TYPES = [
  "NOT APPLICABLE",
  "T JUNCTION",
  "Y JUNCTION",
  "FOUR ARM JUNCTION",
  "STAGGERED JUNCTION",
  "ROUND ABOUT JUNCTION",
  "U TURN",
  "OTHER (SPECIFY)",
];

export const ROAD_CONDITIONS = [
  "POT HOLES",
  "WET / SLIPPERY",
  "UNDER REPAIR",
  "OIL SPILL",
  "GRAVEL / LOOSE SURFACE",
  "GOOD",
];

export const WEATHER_CONDITIONS = [
  "CLEAR",
  "SUNNY",
  "FOG / MIST",
  "CLOUDY",
  "HAIL",
  "OTHER",
];

export const LIGHT_CONDITIONS = [
  "DAY LIGHT",
  "DUSK / DAWN",
  "NIGHT - LIT",
  "NIGHT - UNLIT",
];

export const NATURE_OF_ACCIDENT = [
  "HEAD ON COLLISION",
  "OTHER VEHICLES HIT FROM SIDE",
  "HIT TO OTHER VEHICLES FROM BACK SIDE",
  "HIT TO STATIONED VEHICLE",
  "VEHICLE HIT TO PEDESTRIAN",
  "HIT TO DIVIDER / CENTRE MEDIAN / TREE / WALL / FIXED OBJECT",
  "SELF SKID / VEHICLE TURNED TURTLE",
  "HIT AND RUN / UNKNOWN VEHICLE",
];

export const PRIMARY_CAUSES = [
  "ROAD DEFECTS / POT HOLES",
  "DRIVING UNDER THE INFLUENCE ALCOHOL",
  "DANGEROUS PARKING",
  "MECHANICAL DEFECT / POOR MAINTENANCE OF VEHICLE",
  "POOR ILLUMINATION",
  "DRIVING IN OPPOSITE DIRECTION",
  "JAY WALKING BY PEDESTRIANS",
  "CHILDREN PLAYING / CROSSING THE ROAD",
  "OVER LOADING",
  "DROWSINESS",
  "CELL PHONE DRIVING",
  "TRIPLE RIDING",
  "ANIMALS CAME ACROSS THE ROAD",
  "IMPERFECTION OF DRIVING / MINOR DRIVING",
  "NOT MAINTAINING DISTANCE",
  "DANGEROUS OVER TAKING",
  "SUDDEN LANE CHANGING",
  "RASH / DANGEROUS / RECKLESS DRIVING / OVER SPEED",
  "MENTALLY ILL HEALTH",
  "LACK OF VISIBILITY IN RAIN / FOG",
  "SAREE / CLOTH ENTANGLED IN WHEEL (2 WHEELERS)",
  "SIGNAL JUMP",
  "EXTRA PROJECTION",
  "SUDDEN APPLYING OF BRAKES",
];

export const SECONDARY_CAUSES = [
  "NEGLIGENCE",
  "OVER SPEED",
  "NOT APPLICABLE",
  "HIT AND RUN",
  "DRINK AND DRIVE",
  "SIGNAL JUMPING",
  "CELL PHONE USAGE",
  "WRONG SIDE DRIVING",
];

export const ACCUSED_VEHICLES = [
  "MOTOR CYCLE",
  "AUTO PASSENGER / AUTO TROLLY",
  "CAR / TAXI",
  "RTC BUS",
  "PVT BUS",
  "LORRY / TIPPER / OTHER HEAVY VEHICLE",
  "BOLERO",
  "CRANE",
  "TOOFAN",
  "TRACTOR",
  "DCM",
  "SCHOOL BUS",
  "COLLEGE BUS",
  "PRIVATE TRAVELS BUS",
  "RMC",
  "GOODS VEHICLE",
  "BI-CYCLE",
  "WATER TANKER",
  "SELF",
  "OTHER VEHICLE / UNKNOWN VEHICLE",
];

export const VICTIM_VEHICLES = [
  "MOTOR CYCLE",
  "AUTO",
  "CAR / TAXI",
  "BI-CYCLE",
  "BOLERO",
  "RTC BUS",
  "PVT BUS",
  "TRACTOR",
  "LORRY / TIPPER",
  "DCM",
  "TANKERS",
  "SCHOOL BUS",
  "COLLEGE BUS",
  "PRIVATE TRAVELS BUS",
  "PEDESTRIAN",
  "PROPERTY DAMAGE",
  "RMC",
  "WATER TANKER",
  "UNKNOWN VEHICLES",
];

export const HELMET_OPTIONS = [
  "HELMET WEARING",
  "SEAT BELT WEARING",
  "NOT WEARING HELMET",
  "NOT WEARING SEAT BELT",
  "PEDESTRIAN",
  "OTHERS",
];

export const GENDERS = ["Male", "Female", "Other"];

export const BLACK_SPOT_MAPPING: Record<string, string[]> = {
  "MEDCHAL": [
    "Bharath Petrol Pump to Rekulabai X road on NH-44",
    "Mahendra Tractars, Athvelly to National Mart (Styele Mart) on NH-44",
    "Live Kitchen, Medchal to Bank of India, Medchal on NH-44",
    "Samprada Multi Speciality Hospital, Medchal to SV Hotel, Medchal on NH-44",
    "SV Hotel, Medchal to Dr.B.R.Ambedkar statue on NH-44",
    "Dr. B.R Ambedkar statue Medchal to Classic dhaba on NH-44",
    "Medchal Check Post (SLR Lodge to Priyadarshini Hotel) on NH-44",
  ],
  "PATANCHERU": [
    "Near Hanuman Temple to Bharat petrol pump, on NH-65",
    "Isnapur X road on NH-65",
    "Muttangi Divine Word Centre Church , On NH-65 From Sangareddy to Patancheru Road",
    "Muttangi village Masijid to ORR Exit no.3 (Beside Masjid) on NH-65",
    "Novapan T Junction, Patancheru, on NH -65 road",
    "Santhi Nagar kaman, (Opposite Masjid) to Bajaj Electronics, Patancheru on NH-65",
    "Bajaj Electronics to (Near MPDO Office) Bhasweswara statue Patancheruon NH-65",
  ],
  "RC PURAM": [
    "Ayodya Udipi Hotel to Ambedkar statue/Dimond point hotel on NH-65",
    "Pantaloons cloth showroom to Royaloak Furniture shop on NH-65",
    "Sri Manikanta Shopping Complex to Asian Jyothi Cinima's Theater (From Sangareddy to Hyderabad road on NH-65)",
    "Hotel Sitara Grand to Bajaj Electronics, RC Puram on NH-65",
    "BHEL X Roads",
  ],
  "CHANDANAGAR": [
    "Royal Mandi the Arebian Restaurant to Sri Sai Dental Hospital on NH-65",
  ],
  "MIYAPUR": [
    "My Home Raka, Madeenaguda to Croma Deepthi srinagar on NH-65",
    "Paramitha Hospital to Mytri Nagar Kaman, Madeenaguda On NH-65",
    "Mytri Nagar Kaman, Madeenaguda to Indian Oil Petrol Pump near Alwyn X road On NH-65",
    "Mee Seva Miyapur road(Opposit:- Hangout Bar) to Indian Oil Patrol pump, Miyapur Bas stop on NH-65",
    "Miyapur Metro Pillar No:A-619 to A-642 On NH-65",
  ],
  "KPHB": [
    "Metro Pillar no.A-723 to Metro Pillar No. A-740 on NH-65(JNTU Junction to Kalamandir Cloth Show room)",
  ],
  "KUKATPALLY": [
    "Metro Pillar No. A-740 to A-763 on NH-65 (Kalamandir cloth show room to South indian shopping mall)",
    "Metro Pillar No. A-824 to A-841 on NH-65 (Kukatpally Police station Building to Chetak Bike show room)",
    "Metro Pillar No. A-874 to A-896 on NH-65 ( Dream Bikes toTelangana ruchulu resturant)",
  ],
  "BALANAGAR": [
    "D-mart, IDPL U-turn to Soujanya Hospital, Balanagar on NH-765 D",
  ],
  "JEEDIMETLA": [
    "Quthbullapur x road to Maangalya Shopping mall Jeedimetla on NH-765 D",
    "Jeedimetla Police station to Shubham Celebration Family Restaurant on NH-765D",
    "Shubham Celebration Family Restaurant to Sri Anusha Estates Apartments on NH-765D",
  ],
  "DUNDIGAL": [
    "Gayathri meadows to SBVK Convention on NH-765 D",
    "Gandimaisamma X road (Universal Bekary to Vedika function hall, Gandimaisamma) (Sri Woodland bar & restaurant to Satyam Timbers)",
  ],
  "GENOME VALLEY": [
    "Achaipally 'T' Junction on Rajiv Rahadari",
  ],
  "GACHIBOWLI": [
    "SBI University campus branch to Masjid banda T-Junction via HCU Main Gate on Old Mumbai Highway.",
    "Hafeezpet Chilla to Hafeezpet Flyover Starting point",
    "South India Shopping mall to Flyover Starting point at Pista House Restaurant..",
    "Orgin Fitness Gym 'T' Junction Raghavendra colony to Ramki Dosa, Navya T Junction, Ameenpur on Major Road From Biramguda kaman to Krishnareddy pet",
    "Wipro Circle (Four Lanes)",
    "TNGO Singal to Prisum Pub road/Jayabheri the Meadows",
  ],
};

export const PERSON_TYPES = [
  "Driver",
  "Rider",
  "Rider & Pillion rider",
  "Pillion rider",
  "Inmate",
  "Pedestrian",
  "Passenger",
  "Vehicle Damage",
  "Property Damage",
  "Pedestrian & Rider",
];

export const CASE_STATUS = [
  "Under Investigation",
  "Charge Sheet Filed",
  "Pending Trial",
  "Disposed",
  "Closed",
  "Case Transferred",
];

export const AGE_OF_VEHICLE = [
  "LESS THAN 5 YEARS",
  "5 - 10 YEARS",
  "10.1 - 15 YEARS",
  "> 15 YEARS",
  "AGE NOT KNOWN",
];

// ============================================================================
// Form sections (80+ fields, schema driven)
// ============================================================================

export const FORM_SECTIONS: SectionDef[] = [
  {
    id: "case",
    title: "Section 1: Case Identification",
    accent: "gov",
    fields: [
      { name: "loDivision", label: "Law & Order Division", type: "select", options: LO_DIVISIONS, required: true, strictOptions: true, help: "Filters the Police Station list below. Fixed list only — this value controls who can access the report." },
      { name: "investigatingOfficer", label: "Name of the I.O", type: "text", required: true, placeholder: "Investigating officer name" },
      { name: "ioContact", label: "I.O Contact Number", type: "text", placeholder: "Mobile number" },
      { name: "divStaff", label: "Division Staff", type: "text", placeholder: "Division staff name" },
      { name: "policeStation", label: "Name of the Police Station", type: "select", options: POLICE_STATIONS, required: true },
      { name: "trafficPS", label: "Name of the Traffic PS", type: "text", readOnly: true, placeholder: "Auto-filled from Police Station" },
      { name: "loZone", label: "Name of the L&O Zone", type: "text", readOnly: true, placeholder: "Auto-filled from Police Station" },
      { name: "trafficDivision", label: "Name of the Traffic Division", type: "text", readOnly: true, placeholder: "Auto-filled from Police Station" },
      { name: "trafficZone", label: "Name of the Traffic Zone", type: "text", readOnly: true, placeholder: "Auto-filled from Police Station" },
      { name: "psDistrict", label: "Name of the District", type: "text", readOnly: true, placeholder: "Auto-filled from Police Station" },
      { name: "crimeNumber", label: "Crime / FIR Number", type: "text", required: true, placeholder: "e.g. 123/2026" },
      { name: "sectionOfLaw", label: "Section of Law (BNS)", type: "text", placeholder: "e.g. 106(1)", help: "Auto-fills Head of Crime & Accident Type if it matches a known section" },
      { name: "headOfCrime", label: "Head of Crime", type: "select", options: HEAD_OF_CRIME_OPTIONS, placeholder: "Auto-filled from Section of Law", help: "Auto-filled from Section of Law; change it here if needed" },
      { name: "sectionAltered", label: "Section Altered From", type: "text", placeholder: "e.g. Section altered from BNS 106(1)" },
      { name: "accidentType", label: "Accident Type", type: "radio", options: ACCIDENT_TYPES, required: true, help: "Drives fatal / non-fatal statistics" },
      { name: "dateOfOccurrence", label: "Date of Occurrence", type: "date", required: true },
      { name: "dayOfOccurrence", label: "Day of the Occurrence", type: "text", readOnly: true, placeholder: "Auto-filled from Date of Occurrence" },
      { name: "monthOfReport", label: "Month of Report", type: "text", readOnly: true, placeholder: "Auto-filled from Date of Occurrence" },
      { name: "timeOfOccurrence", label: "Time of Occurrence", type: "time" },
      { name: "dateOfReport", label: "Date of Report", type: "date" },
      { name: "timeOfReport", label: "Time of Report", type: "time" },
      { name: "timeGroup", label: "Time Group", type: "select", options: TIME_GROUPS },
      { name: "placeOfAccident", label: "Place of Accident", type: "text", required: true, colSpan: 2, placeholder: "Detailed place of accident" },
      { name: "factsOfCase", label: "Facts of the Case", type: "textarea", colSpan: 2, placeholder: "Case facts, evidence and circumstances" },
    ],
  },
  {
    id: "location",
    title: "Section 2: Accident Location & Nature",
    accent: "emerald",
    fields: [
      { name: "latitude", label: "Latitude", type: "text", readOnly: true, placeholder: "Use \"Get Coordinates\" below" },
      { name: "longitude", label: "Longitude", type: "text", readOnly: true, placeholder: "Use \"Get Coordinates\" below" },
      { name: "locationOfAccident", label: "Location Type", type: "select", options: LOCATION_TYPES },
      { name: "roadStretch", label: "Road Stretch (From - To)", type: "text", colSpan: 2, placeholder: "From location to location" },
      { name: "roadType", label: "Which Road? (NH / SH / ORR / Local)", type: "select", options: ROAD_TYPES, required: true },
      { name: "roadDepartment", label: "Which Department Road?", type: "select", options: ROAD_DEPARTMENTS },
      { name: "roadFeatures", label: "Road Features", type: "select", options: ROAD_FEATURES },
      { name: "junctionType", label: "Junction Type", type: "select", options: JUNCTION_TYPES },
      { name: "roadCondition", label: "Road Condition", type: "select", options: ROAD_CONDITIONS },
      { name: "weatherCondition", label: "Weather Condition", type: "select", options: WEATHER_CONDITIONS },
      { name: "lightCondition", label: "Light / Visibility Condition", type: "select", options: LIGHT_CONDITIONS },
      { name: "numberOfVehicles", label: "No. of Vehicles Involved", type: "number", min: 0, placeholder: "0" },
      { name: "natureOfAccidentBrief", label: "Nature of Accident (Brief)", type: "text", colSpan: 2, placeholder: "Brief summary" },
      { name: "detailedNatureOfAccident", label: "Nature of Accident (Detailed)", type: "select", options: NATURE_OF_ACCIDENT, colSpan: 2 },
      { name: "primaryCause", label: "Primary Cause of Accident", type: "select", options: PRIMARY_CAUSES, colSpan: 2 },
      { name: "secondaryCause", label: "Secondary Cause of Accident", type: "select", options: SECONDARY_CAUSES },
    ],
  },
  {
    id: "casualty",
    title: "Section 3: Casualty Summary",
    accent: "red",
    fields: [
      { name: "totalDeaths", label: "Total Deaths", type: "number", min: 0, placeholder: "0", help: "Drives total deaths metric" },
      { name: "totalInjured", label: "Total Injured Persons", type: "number", min: 0, placeholder: "0", help: "Drives total injured metric" },
      { name: "grievousInjuries", label: "Grievously Injured", type: "number", min: 0, placeholder: "0" },
      { name: "minorInjuries", label: "Minor Injuries", type: "number", min: 0, placeholder: "0" },
      { name: "pedestriansInvolved", label: "Pedestrians Involved", type: "number", min: 0, placeholder: "0" },
      { name: "injuredPersonType", label: "Type of Injured Person", type: "select", options: PERSON_TYPES, strictOptions: true },
      { name: "deceasedPersonType", label: "Type of Deceased Person", type: "select", options: PERSON_TYPES, strictOptions: true },
    ],
  },
  {
    id: "accused",
    title: "Section 4: Accused Details",
    accent: "amber",
    fields: [
      { name: "accusedDetailsKnown", label: "Accused Details", type: "radio", options: ["Known", "Unknown"], help: "If Unknown, only Accused Vehicle can be entered — every other accused field is disabled" },
      { name: "accusedName", label: "Accused Name", type: "text", placeholder: "Full name", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedVehicle", label: "Accused Vehicle", type: "select", options: ACCUSED_VEHICLES },
      { name: "accusedVehicleNumber", label: "Accused Vehicle Number", type: "text", placeholder: "TS09 AB 1234", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedVehicleYear", label: "Year of Vehicle Manufacture", type: "number", min: 1970, max: new Date().getFullYear(), placeholder: "e.g. 2018", help: "Auto-fills Age of Vehicle", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedVehicleAge", label: "Age of Vehicle", type: "text", readOnly: true, placeholder: "Auto-filled from Year of Manufacture", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedLoaded", label: "Vehicle Loaded?", type: "radio", options: YES_NO, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedPersonsCount", label: "No. of Persons on Accused Vehicle", type: "number", min: 0, placeholder: "0", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedDDReading", label: "Accused DD Reading / Viscera / Blood Sample", type: "ddreading", options: DD_READING_OPTIONS, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedHelmet", label: "Accused Helmet / Seat Belt", type: "select", options: HELMET_OPTIONS, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedDL", label: "DL Details of Accused", type: "text", placeholder: "Driving licence number", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedDLSubmitted", label: "Driving Licence Submitted?", type: "radio", options: YES_NO, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedInsurance", label: "Accused Insurance?", type: "radio", options: YES_NO, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedOccupation", label: "Occupation of Accused", type: "text", placeholder: "Occupation", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedAge", label: "Age of Accused", type: "text", placeholder: "e.g. 25, 30 (comma-separated if more than one)", help: "Enter multiple ages separated by commas if there is more than one accused", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedGender", label: "Accused Gender", type: "select", options: GENDERS, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedMinor", label: "Accused is a Minor", type: "radio", options: YES_NO, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedRearViewMirrors", label: "Rear View Mirrors Present?", type: "radio", options: YES_NO, disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedDeliveryBoy", label: "Accused is a Delivery Rider", type: "checkbox", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedITEmployee", label: "Accused is an IT Employee", type: "checkbox", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
      { name: "accusedPolicePersonnel", label: "Accused is a Police Personnel", type: "checkbox", disabledWhen: (d) => d.accusedDetailsKnown === "Unknown" },
    ],
  },
  {
    id: "victim",
    title: "Section 5: Victim Details",
    accent: "sky",
    fields: [
      { name: "victimName", label: "Victim Name", type: "text", placeholder: "Full name" },
      { name: "victimVehicle", label: "Victim Vehicle", type: "select", options: VICTIM_VEHICLES },
      { name: "victimVehicleNumber", label: "Victim Vehicle Number", type: "text", placeholder: "TS09 CD 5678", disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimVehicleYear", label: "Year of Vehicle Manufacture", type: "number", min: 1970, max: new Date().getFullYear(), placeholder: "e.g. 2018", help: "Auto-fills Age of Vehicle", disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimVehicleAge", label: "Age of Vehicle", type: "text", readOnly: true, placeholder: "Auto-filled from Year of Manufacture", disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimPersonsCount", label: "No. of Persons on Victim Vehicle", type: "number", min: 0, placeholder: "0", disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimDDReading", label: "Victim DD Reading / Viscera / Blood Sample", type: "ddreading", options: DD_READING_OPTIONS },
      { name: "victimHelmet", label: "Victim Helmet / Seat Belt", type: "select", options: HELMET_OPTIONS, disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimDL", label: "DL Details of Victim", type: "text", placeholder: "Driving licence number", disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimInsurance", label: "Victim Insurance?", type: "radio", options: YES_NO, disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimOccupation", label: "Occupation of Victim", type: "text", placeholder: "Occupation" },
      { name: "victimAge", label: "Age of Victim", type: "text", placeholder: "e.g. 25, 30 (comma-separated if more than one)", help: "Enter multiple ages separated by commas if there is more than one victim" },
      { name: "victimGender", label: "Victim Gender", type: "select", options: GENDERS },
      { name: "victimMinor", label: "Victim is a Minor", type: "radio", options: YES_NO },
      { name: "cctvFootage", label: "CCTV Footage Available?", type: "radio", options: YES_NO },
      { name: "victimRearViewMirrors", label: "Rear View Mirrors Present?", type: "radio", options: YES_NO, disabledWhen: (d) => d.victimVehicle === "PEDESTRIAN" },
      { name: "victimDeliveryBoy", label: "Victim is a Delivery Rider", type: "checkbox" },
      { name: "victimITEmployee", label: "Victim is an IT Employee", type: "checkbox" },
      { name: "victimPolicePersonnel", label: "Victim is a Police Personnel", type: "checkbox" },
    ],
  },
  {
    id: "blackspot",
    title: "Section 6: Black Spot",
    accent: "lime",
    fields: [
      { name: "blackSpot", label: "Is this a Black Spot?", type: "radio", options: YES_NO, help: "Drives black spot metric" },
      { name: "blackSpotRange", label: "Black Spot Range (From - To)", type: "select", options: [], colSpan: 2, placeholder: "Select the black spot stretch" },
    ],
  },
  {
    id: "investigation",
    title: "Section 7: Investigation & Legal",
    accent: "violet",
    fields: [
      { name: "hitAndRun", label: "Hit and Run Case?", type: "radio", options: YES_NO, help: "Drives hit & run metric" },
      { name: "arrestMade", label: "Arrest Made?", type: "radio", options: YES_NO },
      { name: "chargeSheetFiled", label: "Charge Sheet Filed?", type: "radio", options: YES_NO },
      { name: "caseStatus", label: "Case Status", type: "select", options: CASE_STATUS },
      { name: "witnesses", label: "Witnesses", type: "textarea", colSpan: 2, placeholder: "Witness names and statements summary" },
    ],
  },
  {
    id: "others",
    title: "Section 8: Facts & Others",
    accent: "gov",
    fields: [
      { name: "policeDetail", label: "Police Present at Spot?", type: "radio", options: YES_NO },
      { name: "sportsBike", label: "Sports Bike Involved?", type: "radio", options: YES_NO },
      { name: "waterTanker", label: "Water Tanker Involved?", type: "radio", options: YES_NO },
      { name: "schoolBusInvolved", label: "School Bus Involved?", type: "radio", options: YES_NO },
      { name: "collegeBusInvolved", label: "College Bus Involved?", type: "radio", options: YES_NO },
      { name: "govVehicleInvolved", label: "Government Vehicle Involved?", type: "radio", options: YES_NO },
      { name: "remarks", label: "Remarks", type: "textarea", colSpan: 2, placeholder: "Additional remarks" },
    ],
  },
];

/** Flat list of every field across all sections. */
export const ALL_FIELDS = FORM_SECTIONS.flatMap((s) => s.fields);

/** Names of fields that are mandatory before a report can be submitted. */
// ============================================================================
// Completion status — derived live from the report data, not stored.
// A report is "Completed" once EVERY field in Sections 1 (Case
// Identification), 2 (Accident Location & Nature), 3 (Casualty Summary),
// and 6 (Black Spot) is filled in; otherwise it's "Pending". This is
// broader than the mandatory-for-submit fields (MANDATORY_FIELDS /
// field.required below), which only gate the Submit button.
//
// Two kinds of fields are excluded from the completeness check, since they
// can never be manually filled or aren't relevant to every report:
//   - readOnly fields (e.g. Traffic PS, Day of Occurrence) — these are
//     auto-derived display fields, not something an officer types in.
//   - blackSpotRange — only applicable when Black Spot is "Yes"; it's
//     hidden on the form (and correctly left blank) otherwise.
//
// Because this is computed on read rather than written to the database, it
// always reflects the report's current data — no separate update step
// needed when a report is edited.
// ============================================================================
export const COMPLETION_SECTION_IDS = ["case", "location", "casualty", "blackspot"];

export function isFieldFilled(value: any): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Fields within a completion-tracked section that actually count toward completeness. */
function completionFieldsForSection(
  section: SectionDef,
  data: Record<string, any>
): FieldDef[] {
  return section.fields.filter((field) => {
    if (field.readOnly) return false;
    if (field.disabledWhen?.(data)) return false;
    if (field.name === "blackSpotRange" && data.blackSpot !== "Yes") return false;
    if (field.name === "injuredPersonType" && !(Number(data.totalInjured) > 0)) return false;
    if (field.name === "deceasedPersonType" && !(Number(data.totalDeaths) > 0)) return false;
    return true;
  });
}

export function getCompletionStatus(
  data: Record<string, any> | undefined
): "Pending" | "Completed" {
  const d = data || {};
  for (const section of FORM_SECTIONS) {
    if (!COMPLETION_SECTION_IDS.includes(section.id)) continue;
    for (const field of completionFieldsForSection(section, d)) {
      if (!isFieldFilled(d[field.name])) return "Pending";
    }
  }
  return "Completed";
}

export const MANDATORY_FIELDS = ALL_FIELDS.filter((f) => f.required).map(
  (f) => f.name
);

/** Quick lookup of label by field name (used for table headers / Excel). */
export const FIELD_LABELS: Record<string, string> = ALL_FIELDS.reduce(
  (acc, f) => {
    acc[f.name] = f.label;
    return acc;
  },
  {} as Record<string, string>
);
