// Static reference catalogs for the synthetic textile manufacturing dataset.
// Everything here is demonstration data — plant names are clearly labeled as
// synthetic clusters, not real Sangam facilities.

export const PLANT_TEMPLATES = [
  { code: 'PLANT-A', name: 'Plant A — Bhilwara Cluster', state: 'Rajasthan', location: 'Bhilwara, Rajasthan' },
  { code: 'PLANT-B', name: 'Plant B — Rajasthan Textile Unit', state: 'Rajasthan', location: 'Bhilwara, Rajasthan' },
  { code: 'PLANT-C', name: 'Plant C — Synthetic Textile Unit', state: 'Gujarat', location: 'Surat, Gujarat' },
  { code: 'PLANT-D', name: 'Plant D — Garment Processing Unit', state: 'Maharashtra', location: 'Tarapur, Maharashtra' },
  { code: 'PLANT-E', name: 'Plant E — Fabric Finishing Unit', state: 'Rajasthan', location: 'Bhilwara, Rajasthan' },
  { code: 'PLANT-F', name: 'Plant F — Knitwear Unit', state: 'Tamil Nadu', location: 'Tiruppur, Tamil Nadu' },
  { code: 'PLANT-G', name: 'Plant G — Export Garmenting Unit', state: 'Karnataka', location: 'Bengaluru, Karnataka' },
  { code: 'PLANT-H', name: 'Plant H — Denim & Processing Unit', state: 'Punjab', location: 'Ludhiana, Punjab' },
];

export const DEPARTMENT_FUNCTIONS = [
  'SPINNING', 'WEAVING', 'KNITTING', 'DYEING', 'PRINTING', 'FINISHING',
  'CUTTING', 'STITCHING', 'PACKAGING', 'MAINTENANCE', 'QUALITY', 'WAREHOUSE',
] as const;

export const PROCESS_TYPES = [
  'SPINNING', 'WEAVING', 'KNITTING', 'DYEING', 'PRINTING', 'PROCESSING',
  'FINISHING', 'CUTTING', 'STITCHING', 'ASSEMBLY', 'PACKAGING',
] as const;

export const MACHINE_TYPES_BY_PROCESS: Record<string, string[]> = {
  SPINNING: ['SPINNING_MACHINE'],
  WEAVING: ['LOOM'],
  KNITTING: ['KNITTING_MACHINE'],
  DYEING: ['DYEING_MACHINE'],
  PRINTING: ['PRINTING_MACHINE'],
  PROCESSING: ['DRYER', 'COMPRESSOR', 'BOILER'],
  FINISHING: ['FINISHING_MACHINE'],
  CUTTING: ['CUTTING_MACHINE'],
  STITCHING: ['SEWING_MACHINE', 'EMBROIDERY_MACHINE'],
  ASSEMBLY: ['SEWING_MACHINE'],
  PACKAGING: ['PACKING_MACHINE'],
};

export const MACHINE_MANUFACTURERS = [
  'Rieter', 'Trutzschler', 'Lakshmi Machine Works', 'Picanol', 'Karl Mayer',
  'Murata', 'Savio', 'Monforts', 'Stork Prints', 'Brother Industries',
  'Juki', 'Jack Sewing Machine', 'Barudan', 'Veit', 'Bullmer',
];

export const PRODUCT_CATALOG: Array<{
  category: 'YARN' | 'FABRIC' | 'GARMENT';
  subCategory: string;
  unit: string;
  baseCostRange: [number, number];
  marginRange: [number, number];
}> = [
  { category: 'YARN', subCategory: 'Cotton Yarn', unit: 'KG', baseCostRange: [180, 260], marginRange: [0.12, 0.2] },
  { category: 'YARN', subCategory: 'Polyester Yarn', unit: 'KG', baseCostRange: [120, 180], marginRange: [0.14, 0.22] },
  { category: 'YARN', subCategory: 'Viscose Yarn', unit: 'KG', baseCostRange: [150, 210], marginRange: [0.12, 0.2] },
  { category: 'YARN', subCategory: 'Blended Yarn', unit: 'KG', baseCostRange: [140, 200], marginRange: [0.13, 0.21] },
  { category: 'YARN', subCategory: 'Acrylic Yarn', unit: 'KG', baseCostRange: [130, 190], marginRange: [0.12, 0.19] },
  { category: 'YARN', subCategory: 'Specialty Yarn', unit: 'KG', baseCostRange: [220, 320], marginRange: [0.18, 0.28] },
  { category: 'FABRIC', subCategory: 'Cotton Fabric', unit: 'MTR', baseCostRange: [90, 140], marginRange: [0.15, 0.24] },
  { category: 'FABRIC', subCategory: 'Polyester Fabric', unit: 'MTR', baseCostRange: [70, 110], marginRange: [0.15, 0.23] },
  { category: 'FABRIC', subCategory: 'Viscose Fabric', unit: 'MTR', baseCostRange: [85, 130], marginRange: [0.14, 0.22] },
  { category: 'FABRIC', subCategory: 'Denim', unit: 'MTR', baseCostRange: [110, 170], marginRange: [0.18, 0.27] },
  { category: 'FABRIC', subCategory: 'Blended Fabric', unit: 'MTR', baseCostRange: [95, 145], marginRange: [0.15, 0.23] },
  { category: 'FABRIC', subCategory: 'Technical Fabric', unit: 'MTR', baseCostRange: [150, 240], marginRange: [0.2, 0.3] },
  { category: 'FABRIC', subCategory: 'Knitted Fabric', unit: 'MTR', baseCostRange: [80, 125], marginRange: [0.15, 0.22] },
  { category: 'FABRIC', subCategory: 'Woven Fabric', unit: 'MTR', baseCostRange: [85, 135], marginRange: [0.15, 0.22] },
  { category: 'FABRIC', subCategory: 'Dyed Fabric', unit: 'MTR', baseCostRange: [95, 150], marginRange: [0.16, 0.24] },
  { category: 'FABRIC', subCategory: 'Printed Fabric', unit: 'MTR', baseCostRange: [100, 160], marginRange: [0.17, 0.26] },
  { category: 'FABRIC', subCategory: 'Finished Fabric', unit: 'MTR', baseCostRange: [105, 165], marginRange: [0.17, 0.25] },
  { category: 'GARMENT', subCategory: 'T-Shirts', unit: 'PCS', baseCostRange: [80, 150], marginRange: [0.25, 0.4] },
  { category: 'GARMENT', subCategory: 'Polo Shirts', unit: 'PCS', baseCostRange: [120, 220], marginRange: [0.25, 0.4] },
  { category: 'GARMENT', subCategory: 'Shirts', unit: 'PCS', baseCostRange: [150, 280], marginRange: [0.25, 0.38] },
  { category: 'GARMENT', subCategory: 'Formal Shirts', unit: 'PCS', baseCostRange: [200, 380], marginRange: [0.26, 0.4] },
  { category: 'GARMENT', subCategory: 'Casual Shirts', unit: 'PCS', baseCostRange: [150, 280], marginRange: [0.25, 0.38] },
  { category: 'GARMENT', subCategory: 'Trousers', unit: 'PCS', baseCostRange: [220, 400], marginRange: [0.24, 0.36] },
  { category: 'GARMENT', subCategory: 'Jeans', unit: 'PCS', baseCostRange: [280, 520], marginRange: [0.26, 0.4] },
  { category: 'GARMENT', subCategory: 'Shorts', unit: 'PCS', baseCostRange: [140, 260], marginRange: [0.24, 0.36] },
  { category: 'GARMENT', subCategory: 'Track Pants', unit: 'PCS', baseCostRange: [180, 320], marginRange: [0.24, 0.36] },
  { category: 'GARMENT', subCategory: 'Jackets', unit: 'PCS', baseCostRange: [400, 900], marginRange: [0.28, 0.42] },
  { category: 'GARMENT', subCategory: 'Hoodies', unit: 'PCS', baseCostRange: [300, 550], marginRange: [0.26, 0.4] },
  { category: 'GARMENT', subCategory: 'Sweatshirts', unit: 'PCS', baseCostRange: [260, 480], marginRange: [0.25, 0.38] },
  { category: 'GARMENT', subCategory: 'Dresses', unit: 'PCS', baseCostRange: [300, 600], marginRange: [0.28, 0.42] },
  { category: 'GARMENT', subCategory: 'Kurtas', unit: 'PCS', baseCostRange: [220, 420], marginRange: [0.26, 0.4] },
  { category: 'GARMENT', subCategory: 'Ethnic Wear', unit: 'PCS', baseCostRange: [350, 700], marginRange: [0.3, 0.45] },
  { category: 'GARMENT', subCategory: 'Workwear', unit: 'PCS', baseCostRange: [250, 450], marginRange: [0.2, 0.3] },
  { category: 'GARMENT', subCategory: 'Uniforms', unit: 'PCS', baseCostRange: [230, 420], marginRange: [0.18, 0.28] },
  { category: 'GARMENT', subCategory: 'Sportswear', unit: 'PCS', baseCostRange: [250, 480], marginRange: [0.27, 0.42] },
  { category: 'GARMENT', subCategory: 'Innerwear', unit: 'PCS', baseCostRange: [60, 130], marginRange: [0.22, 0.34] },
  { category: 'GARMENT', subCategory: 'Kidswear', unit: 'PCS', baseCostRange: [100, 220], marginRange: [0.24, 0.36] },
  { category: 'GARMENT', subCategory: 'Home Textiles', unit: 'PCS', baseCostRange: [150, 350], marginRange: [0.2, 0.32] },
];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
export const COLORS = [
  'Jet Black', 'Pure White', 'Navy Blue', 'Charcoal Grey', 'Olive Green',
  'Maroon', 'Royal Blue', 'Beige', 'Sky Blue', 'Mustard Yellow', 'Wine Red',
  'Steel Grey', 'Forest Green', 'Ivory', 'Dusty Pink', 'Indigo',
];
export const FABRIC_COMPOSITIONS = [
  '100% Cotton', '60% Cotton / 40% Polyester', '65% Polyester / 35% Cotton',
  '95% Cotton / 5% Elastane', '100% Polyester', '70% Viscose / 30% Polyester',
  '80% Cotton / 20% Viscose', '100% Viscose', '50% Cotton / 50% Acrylic',
];

export const RAW_MATERIAL_CATALOG: Array<{ code: string; name: string; category: string; unit: string; costRange: [number, number] }> = [
  { code: 'COTTON', name: 'Raw Cotton', category: 'FIBER', unit: 'KG', costRange: [140, 220] },
  { code: 'POLY-FIBER', name: 'Polyester Staple Fiber', category: 'FIBER', unit: 'KG', costRange: [90, 140] },
  { code: 'VISCOSE-FIBER', name: 'Viscose Staple Fiber', category: 'FIBER', unit: 'KG', costRange: [110, 170] },
  { code: 'ELASTANE', name: 'Elastane / Spandex', category: 'FIBER', unit: 'KG', costRange: [350, 520] },
  { code: 'ACRYLIC-FIBER', name: 'Acrylic Fiber', category: 'FIBER', unit: 'KG', costRange: [100, 150] },
  { code: 'REACTIVE-DYE', name: 'Reactive Dye', category: 'DYE_CHEMICAL', unit: 'KG', costRange: [250, 450] },
  { code: 'DISPERSE-DYE', name: 'Disperse Dye', category: 'DYE_CHEMICAL', unit: 'KG', costRange: [230, 420] },
  { code: 'SOFTENER', name: 'Fabric Softener Chemical', category: 'DYE_CHEMICAL', unit: 'KG', costRange: [120, 220] },
  { code: 'CAUSTIC-SODA', name: 'Caustic Soda', category: 'DYE_CHEMICAL', unit: 'KG', costRange: [40, 80] },
  { code: 'THREAD', name: 'Sewing Thread', category: 'TRIM', unit: 'CONE', costRange: [30, 60] },
  { code: 'BUTTONS', name: 'Buttons', category: 'TRIM', unit: 'GROSS', costRange: [80, 180] },
  { code: 'ZIPPERS', name: 'Zippers', category: 'TRIM', unit: 'PCS', costRange: [5, 25] },
  { code: 'LABELS', name: 'Woven Labels', category: 'TRIM', unit: 'PCS', costRange: [1, 4] },
  { code: 'POLYBAG', name: 'Polybags', category: 'PACKAGING', unit: 'PCS', costRange: [1, 3] },
  { code: 'CARTON', name: 'Export Cartons', category: 'PACKAGING', unit: 'PCS', costRange: [25, 60] },
  { code: 'HANGTAG', name: 'Hang Tags', category: 'PACKAGING', unit: 'PCS', costRange: [1, 3] },
];

export const SUPPLIER_REGIONS = [
  'Rajasthan', 'Gujarat', 'Maharashtra', 'Punjab', 'Tamil Nadu', 'Telangana',
  'China', 'Vietnam', 'Bangladesh', 'Turkey',
];

export const CUSTOMER_SEGMENTS = [
  'DOMESTIC_RETAIL', 'WHOLESALE', 'EXPORT', 'INSTITUTIONAL', 'CORPORATE',
  'ECOMMERCE', 'DISTRIBUTOR',
] as const;

export const DOMESTIC_REGIONS = [
  'Rajasthan', 'Gujarat', 'Maharashtra', 'Delhi NCR', 'Punjab', 'Haryana',
  'Uttar Pradesh', 'Madhya Pradesh', 'Karnataka', 'Tamil Nadu', 'Telangana',
  'West Bengal',
];
export const INTERNATIONAL_REGIONS = [
  'Middle East', 'Europe', 'North America', 'Southeast Asia', 'Africa',
];
export const ALL_REGIONS = [...DOMESTIC_REGIONS, ...INTERNATIONAL_REGIONS];

export const DEFECT_CATEGORIES = [
  'COLOR_VARIATION', 'STITCHING_DEFECT', 'FABRIC_DAMAGE', 'HOLE',
  'MEASUREMENT_ERROR', 'PRINTING_DEFECT', 'DYEING_ISSUE', 'FINISHING_DEFECT',
  'SHRINKAGE', 'GSM_DEVIATION', 'PACKAGING_DEFECT',
] as const;

export const DOWNTIME_REASONS = [
  'MECHANICAL_FAILURE', 'ELECTRICAL_FAILURE', 'PREVENTIVE_MAINTENANCE',
  'MATERIAL_SHORTAGE', 'QUALITY_ISSUE', 'OPERATOR_SHORTAGE', 'CHANGEOVER',
  'UTILITY_FAILURE', 'UNEXPECTED_BREAKDOWN', 'OTHER',
] as const;

export const EMPLOYEE_ROLES_BY_FUNCTION: Record<string, string[]> = {
  SPINNING: ['Spinning Operator', 'Line Supervisor'],
  WEAVING: ['Loom Operator', 'Line Supervisor'],
  KNITTING: ['Knitting Operator', 'Line Supervisor'],
  DYEING: ['Dyeing Technician', 'Process Supervisor'],
  PRINTING: ['Printing Technician', 'Process Supervisor'],
  FINISHING: ['Finishing Operator', 'Line Supervisor'],
  CUTTING: ['Cutting Master', 'Line Supervisor'],
  STITCHING: ['Tailor', 'Sewing Machine Operator', 'Line Supervisor'],
  PACKAGING: ['Packing Operator', 'Line Supervisor'],
  MAINTENANCE: ['Maintenance Technician', 'Maintenance Engineer'],
  QUALITY: ['Quality Inspector', 'Quality Engineer'],
  WAREHOUSE: ['Warehouse Operator', 'Inventory Controller'],
};

export const SHIFTS = ['MORNING', 'EVENING', 'NIGHT'] as const;

export const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna',
  'Ishaan', 'Rohan', 'Priya', 'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kavya',
  'Meera', 'Riya', 'Pooja', 'Neha', 'Suresh', 'Ramesh', 'Mahesh', 'Dinesh',
  'Rakesh', 'Sunita', 'Geeta', 'Lata', 'Kiran', 'Deepak',
];
export const LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Agarwal', 'Jain', 'Mehta', 'Patel', 'Singh',
  'Kumar', 'Yadav', 'Chauhan', 'Rathore', 'Soni', 'Mali', 'Joshi', 'Nair',
  'Reddy', 'Iyer', 'Bansal', 'Khanna',
];
