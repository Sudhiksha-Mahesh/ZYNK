/* mock-data.js – Centralized Mock Data & Service Abstraction for Phase 1, 2, 3 & 4 */

import { get, set } from './storage.js';
import {
  isSupabaseConfigured,
  sbSelect,
  sbUpsert,
  sbDelete,
  toDbCustomer,
  fromDbCustomer,
  toDbProduct,
  fromDbProduct,
  toDbOrder,
  fromDbOrder,
  toDbBill,
  fromDbBill,
  toDbOrgSettings,
  fromDbOrgSettings,
  toDbBillSettings,
  fromDbBillSettings
} from './supabase.js';

const KEYS = {
  users: 'users',
  orders: 'orders',
  bills: 'bills',
  customers: 'customers',
  products: 'products',
  activities: 'activities',
  orgSettings: 'orgSettings',
  billSettings: 'billSettings',
  categoryPriorities: 'categoryPriorities',
  categoryTamil: 'categoryTamil',
  version: 'data_version'
};

const CURRENT_DATA_VERSION = 'v5.0';

/** Default bill settings containing all 18 configurable options with Tamil localization */
const DEFAULT_BILL_SETTINGS = {
  // A. Numbering & Format
  billPrefix: 'NS-',
  nextBillSeq: 109,
  orderPrefix: 'ORD-',
  nextOrderSeq: 8,
  currency: 'INR',
  paperSize: 'A4',

  // B. Custom Table Column Labels
  colProductLabel: 'Product / Service',
  colProductLabel_ta: 'பொருள் / சேவை',
  colQtyLabel: 'Quantity',
  colQtyLabel_ta: 'அளவு',
  colPriceLabel: 'Price per unit',
  colPriceLabel_ta: 'விலை',
  colTotalLabel: 'Amount',
  colTotalLabel_ta: 'தொகை',

  // C. Display Preferences
  showTagline: true,
  showSocialHandles: true,

  // D. Default Notes
  defaultNotes: 'Payment is due within 15 days of invoice date. Cheques / transfers payable to Northstar Studio.',
  defaultNotes_ta: 'விலைப்பட்டியல் தேதியிலிருந்து 15 நாட்களுக்குள் கட்டணம் செலுத்தப்பட வேண்டும்.',

  // E. Footer Message
  footerMessage: 'Thank you for your business! From cart to cash, effortlessly.',
  footerMessage_ta: 'தங்கள் வணிகத்திற்கு நன்றி! கூடை முதல் பணம் வரை, மிக எளிதாக.',

  // F. Official / Signature Details
  officialName: 'Alex Morgan',
  officialContact: '+91 98765 40000',
  gpayNumber: '',
  officialSignatureLabel: 'Authorized Signature',
  officialSignatureLabel_ta: 'அங்கீகரிக்கப்பட்ட கையொப்பம்',
  customerSignatureLabel: 'Customer Signature',
  customerSignatureLabel_ta: 'வாடிக்கையாளர் கையொப்பம்'
};

const DEFAULT_ORG_SETTINGS = {
  name: 'Northstar Studio',
  name_ta: 'நார்த்ஸ்டார் ஸ்டுடியோ',
  tagline: 'From cart to cash, effortlessly.',
  tagline_ta: 'கூடை முதல் பணம் வரை, மிக எளிதாக.',
  logo: 'assets/logo.svg',
  address: 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038',
  address_ta: 'இந்திரா நகர் 100 அடி சாலை, பெங்களூரு, கர்நாடகா 560038',
  phone: '+91 80 4123 4567',
  whatsapp: '+91 98765 43210',
  instagram: '@northstar.studio',
  facebook: 'facebook.com/northstarstudio',
  website: 'https://northstar.studio'
};

const DEFAULT_UNITS = [
  'Piece',
  'Nos',
  'Kg',
  'Gram',
  'Litre',
  'Millilitre',
  'Meter',
  'Feet',
  'Hour',
  'Day',
  'Box',
  'Set',
  'Service'
];

/** Seed initial demo data */
function seedDemoData(force = false) {
  if (force || get(KEYS.version) !== CURRENT_DATA_VERSION) {
    // 1. Users
    set(KEYS.users, [
      {
        id: 1,
        name: 'Alex Morgan',
        email: 'admin@zynk.demo',
        password: 'Admin@123',
        role: 'admin',
        status: 'active',
        createdDate: '2026-10-01',
        lastLogin: '2026-11-23 10:55',
        initials: 'AM'
      },
      {
        id: 2,
        name: 'Taylor Swift',
        email: 'staff@zynk.demo',
        password: 'Staff@123',
        role: 'staff',
        status: 'active',
        createdDate: '2026-10-15',
        lastLogin: '2026-11-22 14:20',
        initials: 'TS'
      }
    ]);

    // 2. Customers
    set(KEYS.customers, [
      {
        id: 1,
        name: 'Green Leaf Cafe',
        name_ta: 'கிரீன் லீஃப் கஃபே',
        phone: '+91 98765 43210',
        email: 'orders@greenleaf.in',
        address: '14, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
        address_ta: '14, 12வது மெயின் ரோடு, எச்ஏஎல் 2வது நிலை, இந்திராநகர், பெங்களூரு - 560038',
        notes: 'Priority F&B account. Standard Net-15 payment terms.',
        notes_ta: 'முக்கிய உணவு & பான வாடிக்கையாளர். நெட்-15 கட்டண விதிமுறைகள்.',
        status: 'active',
        createdDate: '2026-10-15'
      },
      {
        id: 2,
        name: 'Priya Boutique',
        name_ta: 'பிரியா பூட்டிக்',
        phone: '+91 98450 11223',
        email: 'contact@priyaboutique.com',
        address: '42 Commercial Street, Tasker Town, Shivaji Nagar, Bengaluru - 560001',
        address_ta: '42 கமர்ஷியல் ஸ்ட்ரீட், டாஸ்கர் டவுன், சிவாஜி நகர், பெங்களூரு - 560001',
        notes: 'Retail apparel merchant. Requires itemized paper receipt.',
        notes_ta: 'சில்லறை ஆடை வணிகர். உருப்படி ரசீது தேவை.',
        status: 'active',
        createdDate: '2026-10-18'
      },
      {
        id: 3,
        name: 'Aarav Enterprises',
        name_ta: 'ஆரவ் எண்டர்பிரைசஸ்',
        phone: '+91 97110 33445',
        email: 'billing@aaravent.in',
        address: 'B-24 Okhla Industrial Area Phase 1, New Delhi - 110020',
        address_ta: 'B-24 ஓக்லா தொழிற்பேட்டை முதல் கட்டம், புது தில்லி - 110020',
        notes: 'Wholesale client. GST invoice required with IRN.',
        notes_ta: 'மொத்த விற்பனை வாடிக்கையாளர். ஜிஎஸ்டி பில் தேவை.',
        status: 'active',
        createdDate: '2026-10-22'
      },
      {
        id: 4,
        name: 'Zenith Retail',
        name_ta: 'செனித் ரீடெய்ல்',
        phone: '+91 99200 44556',
        email: 'accounts@zenithretail.com',
        address: 'Unit 402, Phoenix Marketcity, Viman Nagar, Pune - 411014',
        address_ta: 'அலகு 402, பீனிக்ஸ் மார்க்கெட்சிட்டி, விமான் நகர், புனே - 411014',
        notes: 'Multi-store retail chain account.',
        notes_ta: 'பல கடை சில்லறை சங்கிலி கணக்கு.',
        status: 'active',
        createdDate: '2026-10-26'
      },
      {
        id: 5,
        name: 'Apex Logistics',
        name_ta: 'அபெக்ஸ் லாஜிஸ்டிக்ஸ்',
        phone: '+91 98300 55667',
        email: 'ops@apexlogistics.in',
        address: 'Plot 78, Road No. 36, Jubilee Hills, Hyderabad - 500033',
        address_ta: 'மனை 78, சாலை எண். 36, ஜூபிலி ஹில்ஸ், ஹைதராபாத் - 500033',
        notes: 'Monthly corporate billing contract.',
        notes_ta: 'மாதாந்திர கார்ப்பரேட் பில்லிங் ஒப்பந்தம்.',
        status: 'active',
        createdDate: '2026-10-28'
      },
      {
        id: 6,
        name: 'Metro Bakers',
        name_ta: 'மெட்ரோ பேக்கர்ஸ்',
        phone: '+91 98100 66778',
        email: 'hello@metrobakers.in',
        address: '89 Anna Salai, Thousand Lights, Chennai - 600002',
        address_ta: '89 அண்ணா சாலை, ஆயிரம் விளக்கு, சென்னை - 600002',
        notes: 'Fresh bakery franchise. Weekly consumables delivery.',
        notes_ta: 'பேக்கரி உரிம நிறுவனம். வாராந்திர விநியோகம்.',
        status: 'active',
        createdDate: '2026-11-01'
      },
      {
        id: 7,
        name: 'Horizon Media',
        name_ta: 'ஹொரைஸன் மீடியா',
        phone: '+91 98900 77889',
        email: 'info@horizonmedia.in',
        address: 'Tower 3, Sector V, Salt Lake City, Kolkata - 700091',
        address_ta: 'டவர் 3, செக்டார் V, சால்ட் லேக் சிட்டி, கொல்கத்தா - 700091',
        notes: 'Creative studio. Software licensing client.',
        notes_ta: 'படைப்பு ஸ்டுடியோ. மென்பொருள் உரிம வாடிக்கையாளர்.',
        status: 'active',
        createdDate: '2026-11-04'
      }
    ]);

    // 3. Products
    set(KEYS.products, [
      {
        id: 1,
        name: 'Point of Sale Terminal X1',
        name_ta: 'விற்பனை முனை முனையம் X1',
        sku: 'POS-X1',
        category: 'Hardware',
        category_ta: 'வன்பொருள்',
        description: 'Dual-display touchscreen billing terminal with built-in 80mm thermal printer.',
        description_ta: 'உள்ளமைக்கப்பட்ட 80 மிமீ தெர்மல் பிரிண்டருடன் கூடிய இரட்டை தொடுதிரை பில்லிங் டெர்மினல்.',
        unit: 'Piece',
        unit_ta: 'எண்ணிக்கை',
        price: 18500,
        priority: 1,
        status: 'active',
        createdDate: '2026-10-10'
      },
      {
        id: 2,
        name: 'Thermal Billing Paper Rolls (Box of 50)',
        name_ta: 'தெர்மல் பில்லிங் காகித ரோல்கள் (50 பெட்டி)',
        sku: 'THM-ROL-50',
        category: 'Supplies',
        category_ta: 'பொருட்கள்',
        description: 'BPA-free high sensitivity thermal paper rolls for POS receipt printers.',
        description_ta: 'ரசீது அச்சுப்பொறிகளுக்கான உயர் உணர்திறன் கொண்ட தெர்மல் காகித ரோல்கள்.',
        unit: 'Box',
        unit_ta: 'பெட்டி',
        price: 1250,
        priority: 2,
        status: 'active',
        createdDate: '2026-10-12'
      },
      {
        id: 3,
        name: 'Handheld Barcode Scanner USB',
        name_ta: 'கையடக்க பார்கோடு ஸ்கேனர் USB',
        sku: 'SCN-USB-01',
        category: 'Hardware',
        category_ta: 'வன்பொருள்',
        description: '1D/2D QR-code laser scanner with auto-trigger stand.',
        description_ta: 'தானியங்கி தூண்டுதல் நிலை கொண்ட லேசர் பார்கோடு ஸ்கேனர்.',
        unit: 'Piece',
        unit_ta: 'எண்ணிக்கை',
        price: 2800,
        priority: 1,
        status: 'active',
        createdDate: '2026-10-14'
      },
      {
        id: 4,
        name: 'Zynk Cloud Billing Suite (Annual License)',
        name_ta: 'ஜிங்க் கிளவுட் பில்லிங் மென்பொருள் (வருடாந்திர உரிமம்)',
        sku: 'LIC-ANNUAL',
        category: 'Subscription',
        category_ta: 'சந்தா',
        description: 'Cloud order management, GST tax invoicing, multi-device sync, and live inventory.',
        description_ta: 'கிளவுட் ஆர்டர் மேலாண்மை, ஜிஎஸ்டி வரி பில்லிங் மற்றும் சரக்கு மேலாண்மை.',
        unit: 'Service',
        unit_ta: 'சேவை',
        price: 12000,
        priority: 4,
        status: 'active',
        createdDate: '2026-10-15'
      },
      {
        id: 5,
        name: 'Onsite POS Installation & Staff Training',
        name_ta: 'நேரடி நிறுவல் மற்றும் பணியாளர் பயிற்சி',
        sku: 'SRV-INSTALL',
        category: 'Service',
        category_ta: 'சேவை',
        description: 'Hardware setup, software onboarding, and staff training session.',
        description_ta: 'வன்பொருள் அமைப்பு, மென்பொருள் பயிற்சி மற்றும் பணியாளர் வழிகாட்டுதல்.',
        unit: 'Hour',
        unit_ta: 'மணிநேரம்',
        price: 3500,
        priority: 3,
        status: 'active',
        createdDate: '2026-10-16'
      },
      {
        id: 6,
        name: 'Wireless Bluetooth Receipt Printer',
        name_ta: 'வயர்லெஸ் புளூடூத் ரசீது பிரிண்டர்',
        sku: 'PRN-BT-02',
        category: 'Hardware',
        category_ta: 'வன்பொருள்',
        description: 'Compact mobile receipt printer for tableside ordering.',
        description_ta: 'மேஜை ஆர்டர்களுக்கான சிறிய மொபைல் ரசீது அச்சுப்பொறி.',
        unit: 'Piece',
        unit_ta: 'எண்ணிக்கை',
        price: 4999,
        priority: 1,
        status: 'active',
        createdDate: '2026-10-18'
      },
      {
        id: 7,
        name: 'Legacy Magnetic Card Reader',
        sku: 'MSR-LEGACY',
        category: 'Hardware',
        description: 'Discontinued track-1/2/3 swipe magnetic reader.',
        unit: 'Piece',
        price: 1450,
        status: 'inactive',
        createdDate: '2026-09-01'
      }
    ]);

    // 4. Orders
    set(KEYS.orders, [
      {
        id: 'ORD-0007',
        customer: 'Green Leaf Cafe',
        phone: '+91 98765 43210',
        address: '14, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
        date: '2026-11-13',
        deliveryDateTime: '2026-11-16 14:00',
        items: [
          { productId: 1, name: 'Point of Sale Terminal X1', unit: 'Piece', price: 18500, qty: 1, amount: 18500 },
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 1250, qty: 2, amount: 2500 },
          { productId: 5, name: 'Onsite POS Installation & Staff Training', unit: 'Hour', price: 1500, qty: 1, amount: 1500 }
        ],
        amount: 22500,
        advancePaid: 4000,
        remainingBalance: 18500,
        status: 'Completed',
        notes: 'Expedited tableside configuration needed before Monday launch.',
        createdBy: 'Alex Morgan',
        createdDate: '2026-11-13',
        lastUpdated: '2026-11-13 16:30',
        hasBill: true,
        billId: 'NS-0108'
      },
      {
        id: 'ORD-0006',
        customer: 'Green Leaf Cafe',
        phone: '+91 98765 43210',
        address: '14, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
        date: '2026-11-12',
        deliveryDateTime: '2026-11-14 11:30',
        items: [
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 1250, qty: 4, amount: 5000 },
          { productId: 5, name: 'Onsite POS Installation & Staff Training', unit: 'Hour', price: 1500, qty: 1, amount: 1500 }
        ],
        amount: 6500,
        advancePaid: 3500,
        remainingBalance: 3000,
        status: 'Completed',
        notes: 'Monthly roll resupply and preventive printer check.',
        createdBy: 'Taylor Swift',
        createdDate: '2026-11-12',
        lastUpdated: '2026-11-12 10:15',
        hasBill: true,
        billId: 'NS-0107'
      },
      {
        id: 'ORD-0005',
        customer: 'Priya Boutique',
        phone: '+91 98450 11223',
        address: '42 Commercial Street, Tasker Town, Shivaji Nagar, Bengaluru - 560001',
        date: '2026-11-10',
        deliveryDateTime: '2026-11-15 17:00',
        items: [
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 1000, qty: 1, amount: 1000 }
        ],
        amount: 1000,
        advancePaid: 0,
        remainingBalance: 1000,
        status: 'Completed',
        notes: 'Awaiting phone confirmation on stock color.',
        createdBy: 'Taylor Swift',
        createdDate: '2026-11-10',
        lastUpdated: '2026-11-10 14:00',
        hasBill: true,
        billId: 'NS-0106'
      },
      {
        id: 'ORD-0004',
        customer: 'Aarav Enterprises',
        phone: '+91 97110 33445',
        address: 'B-24 Okhla Industrial Area Phase 1, New Delhi - 110020',
        date: '2026-11-06',
        deliveryDateTime: '2026-11-08 10:00',
        items: [
          { productId: 1, name: 'Point of Sale Terminal X1', unit: 'Piece', price: 18500, qty: 1, amount: 18500 },
          { productId: 3, name: 'Handheld Barcode Scanner USB', unit: 'Piece', price: 2800, qty: 2, amount: 5600 },
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 900, qty: 1, amount: 900 }
        ],
        amount: 25000,
        advancePaid: 25000,
        remainingBalance: 0,
        status: 'Completed',
        notes: 'Fully paid and delivered. Tax invoice NS-0105 issued.',
        createdBy: 'Alex Morgan',
        createdDate: '2026-11-06',
        lastUpdated: '2026-11-08 11:00',
        hasBill: true,
        billId: 'NS-0105'
      },
      {
        id: 'ORD-0003',
        customer: 'Zenith Retail',
        phone: '+91 99200 44556',
        address: 'Unit 402, Phoenix Marketcity, Viman Nagar, Pune - 411014',
        date: '2026-11-02',
        deliveryDateTime: '2026-11-05 15:30',
        items: [
          { productId: 4, name: 'Zynk Cloud Billing Suite (Annual License)', unit: 'Service', price: 12000, qty: 1, amount: 12000 },
          { productId: 5, name: 'Onsite POS Installation & Staff Training', unit: 'Hour', price: 2200, qty: 1, amount: 2200 }
        ],
        amount: 14200,
        advancePaid: 14200,
        remainingBalance: 0,
        status: 'Completed',
        notes: 'Multi-store software licensing contract fulfilled.',
        createdBy: 'Alex Morgan',
        createdDate: '2026-11-02',
        lastUpdated: '2026-11-05 16:00',
        hasBill: true,
        billId: 'NS-0104'
      },
      {
        id: 'ORD-0002',
        customer: 'Apex Logistics',
        phone: '+91 98300 55667',
        address: 'Plot 78, Road No. 36, Jubilee Hills, Hyderabad - 500033',
        date: '2026-10-28',
        deliveryDateTime: '2026-11-01 12:00',
        items: [
          { productId: 6, name: 'Wireless Bluetooth Receipt Printer', unit: 'Piece', price: 4999, qty: 1, amount: 4999 },
          { productId: 3, name: 'Handheld Barcode Scanner USB', unit: 'Piece', price: 2800, qty: 1, amount: 2800 },
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 1101, qty: 1, amount: 1101 }
        ],
        amount: 8900,
        advancePaid: 2000,
        remainingBalance: 6900,
        status: 'Completed',
        notes: 'Warehouse scanner dispatch confirmed with transport carrier.',
        createdBy: 'Taylor Swift',
        createdDate: '2026-10-28',
        lastUpdated: '2026-10-29 09:30',
        hasBill: true,
        billId: 'NS-0103'
      },
      {
        id: 'ORD-0001',
        customer: 'Metro Bakers',
        phone: '+91 98100 66778',
        address: '89 Anna Salai, Thousand Lights, Chennai - 600002',
        date: '2026-10-25',
        deliveryDateTime: '2026-10-27 10:00',
        items: [
          { productId: 6, name: 'Wireless Bluetooth Receipt Printer', unit: 'Piece', price: 4999, qty: 1, amount: 4999 },
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 501, qty: 1, amount: 501 }
        ],
        amount: 5500,
        advancePaid: 0,
        remainingBalance: 5500,
        status: 'Completed',
        notes: 'Awaiting token advance via UPI before courier pickup.',
        createdBy: 'Taylor Swift',
        createdDate: '2026-10-25',
        lastUpdated: '2026-10-25 15:00',
        hasBill: true,
        billId: 'NS-0102'
      },
      {
        id: 'ORD-0000',
        customer: 'Horizon Media',
        phone: '+91 98900 77889',
        address: 'Tower 3, Sector V, Salt Lake City, Kolkata - 700091',
        date: '2026-10-20',
        deliveryDateTime: '2026-10-22 16:00',
        items: [
          { productId: 5, name: 'Onsite POS Installation & Staff Training', unit: 'Hour', price: 3500, qty: 1, amount: 3500 },
          { productId: 3, name: 'Handheld Barcode Scanner USB', unit: 'Piece', price: 2800, qty: 1, amount: 2800 },
          { productId: 2, name: 'Thermal Billing Paper Rolls (Box of 50)', unit: 'Box', price: 1200, qty: 1, amount: 1200 }
        ],
        amount: 7500,
        advancePaid: 5300,
        remainingBalance: 2200,
        status: 'Completed',
        notes: 'Installation completed. Customer bill NS-0101 issued.',
        createdBy: 'Alex Morgan',
        createdDate: '2026-10-20',
        lastUpdated: '2026-10-22 17:00',
        hasBill: true,
        billId: 'NS-0101'
      }
    ]);

    // 5. Bills (Complete with payments array, item snapshots & settings snapshots)
    set(KEYS.bills, [
      {
        id: 'NS-0108',
        orderId: 'ORD-0007',
        customer: 'Green Leaf Cafe',
        phone: '+91 98765 43210',
        address: '14, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
        date: '2026-11-13',
        amount: 22500,
        paidAmount: 4000,
        balance: 18500,
        status: 'Partially paid',
        createdBy: 'Alex Morgan',
        notes: 'Payment is due within 15 days of invoice date.',
        items: [
          { name: 'Point of Sale Terminal X1', qty: 1, unit: 'Piece', price: 18500, amount: 18500 },
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 2, unit: 'Box', price: 1250, amount: 2500 },
          { name: 'Onsite POS Installation & Staff Training', qty: 1, unit: 'Hour', price: 1500, amount: 1500 }
        ],
        payments: [
          { id: 1, date: '2026-11-13', amount: 4000, method: 'Advance (Order)', ref: 'ORD-0007', notes: 'Advance token payment', recordedBy: 'Alex Morgan' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0107',
        orderId: 'ORD-0006',
        customer: 'Green Leaf Cafe',
        phone: '+91 98765 43210',
        address: '14, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
        date: '2026-11-12',
        amount: 6500,
        paidAmount: 3500,
        balance: 3000,
        status: 'Partially paid',
        createdBy: 'Taylor Swift',
        notes: 'Net-15 days payment terms.',
        items: [
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 4, unit: 'Box', price: 1250, amount: 5000 },
          { name: 'Onsite POS Installation & Staff Training', qty: 1, unit: 'Hour', price: 1500, amount: 1500 }
        ],
        payments: [
          { id: 2, date: '2026-11-12', amount: 3500, method: 'UPI', ref: 'UPI/984521/ICICI', notes: 'Advance token transfer', recordedBy: 'Taylor Swift' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0106',
        orderId: 'ORD-0005',
        customer: 'Priya Boutique',
        phone: '+91 98450 11223',
        address: '42 Commercial Street, Tasker Town, Shivaji Nagar, Bengaluru - 560001',
        date: '2026-11-10',
        amount: 1000,
        paidAmount: 0,
        balance: 1000,
        status: 'Unpaid',
        createdBy: 'Taylor Swift',
        notes: 'Payment due on delivery receipt.',
        items: [
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 1, unit: 'Box', price: 1000, amount: 1000 }
        ],
        payments: [],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0105',
        orderId: 'ORD-0004',
        customer: 'Aarav Enterprises',
        phone: '+91 97110 33445',
        address: 'B-24 Okhla Industrial Area Phase 1, New Delhi - 110020',
        date: '2026-11-06',
        amount: 25000,
        paidAmount: 25000,
        balance: 0,
        status: 'Paid',
        createdBy: 'Alex Morgan',
        notes: 'Full payment received via RTGS.',
        items: [
          { name: 'Point of Sale Terminal X1', qty: 1, unit: 'Piece', price: 18500, amount: 18500 },
          { name: 'Handheld Barcode Scanner USB', qty: 2, unit: 'Piece', price: 2800, amount: 5600 },
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 1, unit: 'Box', price: 900, amount: 900 }
        ],
        payments: [
          { id: 3, date: '2026-11-06', amount: 25000, method: 'Bank Transfer', ref: 'RTGS/HDFC/2026110609', notes: 'Settled in full', recordedBy: 'Alex Morgan' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0104',
        orderId: 'ORD-0003',
        customer: 'Zenith Retail',
        phone: '+91 99200 44556',
        address: 'Unit 402, Phoenix Marketcity, Viman Nagar, Pune - 411014',
        date: '2026-11-02',
        amount: 14200,
        paidAmount: 14200,
        balance: 0,
        status: 'Paid',
        createdBy: 'Alex Morgan',
        notes: 'Corporate license invoicing.',
        items: [
          { name: 'Zynk Cloud Billing Suite (Annual License)', qty: 1, unit: 'Service', price: 12000, amount: 12000 },
          { name: 'Onsite POS Installation & Staff Training', qty: 1, unit: 'Hour', price: 2200, amount: 2200 }
        ],
        payments: [
          { id: 4, date: '2026-11-02', amount: 14200, method: 'Card', ref: 'CARD-AUTH-88902', notes: 'Corporate credit card', recordedBy: 'Alex Morgan' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0103',
        orderId: 'ORD-0002',
        customer: 'Apex Logistics',
        phone: '+91 98300 55667',
        address: 'Plot 78, Road No. 36, Jubilee Hills, Hyderabad - 500033',
        date: '2026-10-28',
        amount: 8900,
        paidAmount: 2000,
        balance: 6900,
        status: 'Partially paid',
        createdBy: 'Taylor Swift',
        notes: 'Balance due upon installation signoff.',
        items: [
          { name: 'Wireless Bluetooth Receipt Printer', qty: 1, unit: 'Piece', price: 4999, amount: 4999 },
          { name: 'Handheld Barcode Scanner USB', qty: 1, unit: 'Piece', price: 2800, amount: 2800 },
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 1, unit: 'Box', price: 1101, amount: 1101 }
        ],
        payments: [
          { id: 5, date: '2026-10-28', amount: 2000, method: 'Advance (Order)', ref: 'ORD-0002', notes: 'Initial token deposit', recordedBy: 'Taylor Swift' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0102',
        orderId: 'ORD-0001',
        customer: 'Metro Bakers',
        phone: '+91 98100 66778',
        address: '89 Anna Salai, Thousand Lights, Chennai - 600002',
        date: '2026-10-25',
        amount: 5500,
        paidAmount: 0,
        balance: 5500,
        status: 'Unpaid',
        createdBy: 'Taylor Swift',
        notes: 'Payment due on delivery receipt.',
        items: [
          { name: 'Wireless Bluetooth Receipt Printer', qty: 1, unit: 'Piece', price: 4999, amount: 4999 },
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 1, unit: 'Box', price: 501, amount: 501 }
        ],
        payments: [],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      },
      {
        id: 'NS-0101',
        orderId: 'ORD-0000',
        customer: 'Horizon Media',
        phone: '+91 98900 77889',
        address: 'Tower 3, Sector V, Salt Lake City, Kolkata - 700091',
        date: '2026-10-20',
        amount: 7500,
        paidAmount: 5300,
        balance: 2200,
        status: 'Partially paid',
        createdBy: 'Alex Morgan',
        notes: 'Net-30 days balance agreement.',
        items: [
          { name: 'Onsite POS Installation & Staff Training', qty: 1, unit: 'Hour', price: 3500, amount: 3500 },
          { name: 'Handheld Barcode Scanner USB', qty: 1, unit: 'Piece', price: 2800, amount: 2800 },
          { name: 'Thermal Billing Paper Rolls (Box of 50)', qty: 1, unit: 'Box', price: 1200, amount: 1200 }
        ],
        payments: [
          { id: 6, date: '2026-10-20', amount: 5300, method: 'Advance (Order)', ref: 'ORD-0000', notes: 'Token advance received', recordedBy: 'Alex Morgan' }
        ],
        snapshotOrg: DEFAULT_ORG_SETTINGS,
        snapshotBillCfg: DEFAULT_BILL_SETTINGS
      }
    ]);

    // 6. Activities (Full auditing metadata)
    set(KEYS.activities, [
      { id: 1, text: 'Payment of ₹25,000 received for NS-0105 from Aarav Enterprises', time: '12 minutes ago', type: 'green', user: 'Alex Morgan', module: 'Bills', action: 'Payment', entityType: 'Bill', entityId: 'NS-0105' },
      { id: 2, text: 'Bill NS-0108 generated for Green Leaf Cafe (₹22,500.00)', time: '2 hours ago', type: 'blue', user: 'Alex Morgan', module: 'Bills', action: 'Bill Generation', entityType: 'Bill', entityId: 'NS-0108' },
      { id: 3, text: 'Order ORD-0007 status updated to Completed', time: '5 hours ago', type: 'amber', user: 'Alex Morgan', module: 'Orders', action: 'Status Update', entityType: 'Order', entityId: 'ORD-0007' },
      { id: 4, text: 'Customer Priya Boutique updated contact details', time: 'Yesterday at 4:30 PM', type: 'blue', user: 'Taylor Swift', module: 'Customers', action: 'Edit', entityType: 'Customer', entityId: '2' },
      { id: 5, text: 'Partial payment of ₹3,500 recorded for NS-0107 via UPI', time: '2 days ago', type: 'green', user: 'Taylor Swift', module: 'Bills', action: 'Payment', entityType: 'Bill', entityId: 'NS-0107' },
      { id: 6, text: 'Admin user Alex Morgan configured Bill Customization settings', time: '3 days ago', type: 'blue', user: 'Alex Morgan', module: 'Administration', action: 'Config Update', entityType: 'Settings', entityId: 'billSettings' },
      { id: 7, text: 'Product POS-X1 pricing adjusted to ₹18,500', time: '4 days ago', type: 'blue', user: 'Alex Morgan', module: 'Products', action: 'Edit', entityType: 'Product', entityId: '1' }
    ]);

    // 7. Settings
    set(KEYS.orgSettings, DEFAULT_ORG_SETTINGS);
    set(KEYS.billSettings, DEFAULT_BILL_SETTINGS);

    set(KEYS.version, CURRENT_DATA_VERSION);
  }
}

/** Generic CRUD */
function getAll(key) {
  return get(KEYS[key]) || [];
}

function syncRecordToSupabase(key, item) {
  if (!isSupabaseConfigured() || !item) return;
  const run = async () => {
    if (key === 'customers') await sbUpsert('customers', toDbCustomer(item));
    else if (key === 'products') await sbUpsert('products', toDbProduct(item));
    else if (key === 'orders') await sbUpsert('orders', toDbOrder(item));
    else if (key === 'bills') await sbUpsert('bills', toDbBill(item));
  };
  run().catch(err => console.warn(`Supabase sync (${key}) failed:`, err.message));
}

function deleteRecordFromSupabase(key, itemsToDelete) {
  if (!isSupabaseConfigured() || !itemsToDelete.length) return;
  const run = async () => {
    for (const item of itemsToDelete) {
      if (key === 'customers' || key === 'products' || key === 'orders' || key === 'bills') {
        await sbDelete(key, 'id', item.id);
      }
    }
  };
  run().catch(err => console.warn(`Supabase delete (${key}) failed:`, err.message));
}

function addItem(key, item) {
  const arr = getAll(key);
  arr.unshift(item);
  set(KEYS[key], arr);
  syncRecordToSupabase(key, item);
  return item;
}

function updateItem(key, predicate, updates) {
  const arr = getAll(key);
  const idx = arr.findIndex(predicate);
  if (idx >= 0) {
    arr[idx] = { ...arr[idx], ...updates };
    set(KEYS[key], arr);
    syncRecordToSupabase(key, arr[idx]);
    return arr[idx];
  }
  return null;
}

function deleteItem(key, predicate) {
  const current = getAll(key);
  const removed = current.filter(predicate);
  const filtered = current.filter(item => !predicate(item));
  set(KEYS[key], filtered);
  deleteRecordFromSupabase(key, removed);
}

function getSettings(type) {
  const key = type === 'org' ? KEYS.orgSettings : KEYS.billSettings;
  const def = type === 'org' ? DEFAULT_ORG_SETTINGS : DEFAULT_BILL_SETTINGS;
  return { ...def, ...(get(key) || {}) };
}

function saveSettings(type, data) {
  const key = type === 'org' ? KEYS.orgSettings : KEYS.billSettings;
  const current = getSettings(type);
  const updated = { ...current, ...data };
  set(key, updated);
  if (isSupabaseConfigured()) {
    const req = type === 'org'
      ? sbUpsert('organization_settings', toDbOrgSettings(updated))
      : sbUpsert('bill_settings', toDbBillSettings(updated));
    req.catch(err => console.warn(`Supabase settings (${type}) sync failed:`, err.message));
  }
  return updated;
}

/** Sequence generators (collision-safe auto-increment) */
function getMaxNumericSuffix(items, prefix) {
  let maxNum = 0;
  for (const item of items) {
    if (!item || !item.id) continue;
    const idStr = String(item.id);
    if (idStr.startsWith(prefix)) {
      const numPart = parseInt(idStr.slice(prefix.length), 10);
      if (!isNaN(numPart) && numPart > maxNum) maxNum = numPart;
    } else {
      const match = idStr.match(/(\d+)$/);
      if (match) {
        const numPart = parseInt(match[1], 10);
        if (!isNaN(numPart) && numPart > maxNum) maxNum = numPart;
      }
    }
  }
  return maxNum;
}

function generateNextOrderNumber() {
  const cfg = getSettings('bill');
  const prefix = cfg.orderPrefix || 'ORD-';
  const maxExisting = getMaxNumericSuffix(getAll('orders'), prefix);
  const seq = Math.max(Number(cfg.nextOrderSeq) || 1, maxExisting + 1);
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function incrementOrderSequence() {
  const cfg = getSettings('bill');
  const prefix = cfg.orderPrefix || 'ORD-';
  const maxExisting = getMaxNumericSuffix(getAll('orders'), prefix);
  const next = Math.max((Number(cfg.nextOrderSeq) || 1) + 1, maxExisting + 1);
  saveSettings('bill', { nextOrderSeq: next });
}

function generateNextBillNumber() {
  const cfg = getSettings('bill');
  const prefix = cfg.billPrefix || 'NS-';
  const maxExisting = getMaxNumericSuffix(getAll('bills'), prefix);
  const seq = Math.max(Number(cfg.nextBillSeq) || 1, maxExisting + 1);
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function incrementBillSequence() {
  const cfg = getSettings('bill');
  const prefix = cfg.billPrefix || 'NS-';
  const maxExisting = getMaxNumericSuffix(getAll('bills'), prefix);
  const next = Math.max((Number(cfg.nextBillSeq) || 1) + 1, maxExisting + 1);
  saveSettings('bill', { nextBillSeq: next });
}

/** Category priority configuration */
const DEFAULT_CATEGORY_PRIORITIES = {
  'Hardware': 1,
  'Supplies': 2,
  'Service': 3,
  'Subscription': 4,
  'General': 5
};

const DEFAULT_CATEGORY_TAMIL_MAP = {
  'Hardware': 'வன்பொருள்',
  'Supplies': 'பொருட்கள்',
  'Service': 'சேவை',
  'Subscription': 'சந்தா',
  'Electronics': 'மின்னணுவியல்',
  'General': 'பொதுவானது'
};

const DEFAULT_UNITS_TAMIL_MAP = {
  'Piece': 'எண்ணிக்கை',
  'Nos': 'எண்கள்',
  'Kg': 'கிலோ',
  'Gram': 'கிராம்',
  'Litre': 'லிட்டர்',
  'Millilitre': 'மில்லிலிட்டர்',
  'Meter': 'மீட்டர்',
  'Feet': 'அடி',
  'Hour': 'மணிநேரம்',
  'Day': 'நாள்',
  'Box': 'பெட்டி',
  'Set': 'தொகுப்பு',
  'Service': 'சேவை'
};

function syncCategoriesToSupabase() {
  if (!isSupabaseConfigured()) return;
  const priorities = getCategoryPriorities();
  const tamilMap = getCategoryTamilMap();
  const names = new Set([...Object.keys(priorities), ...Object.keys(tamilMap)]);
  const rows = [...names].map(name => ({
    name,
    name_ta: tamilMap[name] || '',
    priority: priorities[name] !== undefined ? Number(priorities[name]) : 99
  }));
  sbUpsert('categories', rows, 'name').catch(err => console.warn('Supabase categories sync failed:', err.message));
}

function getCategoryPriorities() {
  const custom = get(KEYS.categoryPriorities);
  return { ...DEFAULT_CATEGORY_PRIORITIES, ...(custom || {}) };
}

function saveCategoryPriorities(priorities) {
  set(KEYS.categoryPriorities, priorities);
  syncCategoriesToSupabase();
}

function getCategoryPriority(category) {
  const priorities = getCategoryPriorities();
  return priorities[category] !== undefined ? Number(priorities[category]) : 99;
}

function getCategoryTamilMap() {
  const custom = get(KEYS.categoryTamil);
  return { ...DEFAULT_CATEGORY_TAMIL_MAP, ...(custom || {}) };
}

function saveCategoryTamilMap(map) {
  set(KEYS.categoryTamil, map);
  syncCategoriesToSupabase();
}

function getCategoryTamil(category) {
  if (!category) return '';
  const map = getCategoryTamilMap();
  return map[category] || category;
}

function getUnitTamil(unit) {
  if (!unit) return '';
  return DEFAULT_UNITS_TAMIL_MAP[unit] || unit;
}

/** Activity logger with comprehensive fields */
function logActivity(text, type = 'green', entityId = null, user = 'Alex Morgan', module = 'System', action = 'Action', entityType = 'Entity') {
  const activities = getAll('activities');
  const newAct = {
    id: Date.now(),
    text,
    time: 'Just now',
    type,
    user: user || 'Alex Morgan',
    module: module || 'System',
    action: action || 'Action',
    entityType: entityType || 'General',
    entityId: entityId || 'N/A',
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };
  activities.unshift(newAct);
  set(KEYS.activities, activities.slice(0, 100));
  return newAct;
}

/** Calculates live transaction and balance metrics for a specific customer */
function getCustomerMetrics(customerName) {
  const orders = getAll('orders').filter(o => o.customer === customerName);
  const bills = getAll('bills').filter(b => b.customer === customerName);

  const totalOrders = orders.length;
  const completedOrders = orders.filter(o => o.status === 'Completed').length;
  const inProgressOrders = orders.filter(o => o.status === 'In Progress').length;
  const pendingOrders = orders.filter(o => o.status === 'Pending').length;
  const cancelledOrders = orders.filter(o => o.status === 'Cancelled').length;

  const totalBilled = bills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const totalPaid = bills.reduce((sum, b) => sum + (b.paidAmount != null ? b.paidAmount : (b.paid ? b.amount : 0)), 0);
  const outstandingBalance = bills.reduce((sum, b) => sum + (b.balance != null ? b.balance : (b.amount - (b.paid ? b.amount : 0))), 0);

  return {
    totalOrders,
    completedOrders,
    inProgressOrders,
    pendingOrders,
    cancelledOrders,
    totalBilled,
    totalPaid,
    outstandingBalance,
    orders,
    bills
  };
}

/**
 * Order -> Bill Transformation with Snapshot Preservation & Payment Linking
 */
function convertOrderToBill(orderId, currentUser = 'Alex Morgan', language = 'en') {
  const orders = getAll('orders');
  const order = orders.find(o => o.id === orderId);

  if (!order) {
    return { success: false, message: 'Order not found.' };
  }

  if (order.status !== 'Completed') {
    return {
      success: false,
      message: `Cannot generate bill: Order ${order.id} is currently "${order.status}". Only "Completed" orders can be converted.`
    };
  }

  // Prevent duplicates
  const bills = getAll('bills');
  const existingBill = bills.find(b => b.orderId === orderId);
  if (existingBill) {
    return {
      success: false,
      message: `Bill ${existingBill.id} already exists for Order ${order.id}. Duplicate bill generation is prevented.`,
      bill: existingBill
    };
  }

  const billId = generateNextBillNumber();
  const today = new Date().toISOString().split('T')[0];
  const advance = Number(order.advancePaid || 0);
  const total = Number(order.amount || 0);
  const balance = Math.max(0, total - advance);

  let billStatus = 'Unpaid';
  if (balance <= 0) {
    billStatus = 'Paid';
  } else if (advance > 0) {
    billStatus = 'Partially paid';
  }

  // Initial payments array: carries advance exactly once
  const initialPayments = [];
  if (advance > 0) {
    initialPayments.push({
      id: 1,
      date: order.date || today,
      amount: advance,
      method: 'Advance Token (Order)',
      ref: order.id,
      notes: 'Initial advance deposit carried from order',
      recordedBy: currentUser
    });
  }

  const newBill = {
    id: billId,
    orderId: order.id,
    customer: order.customer,
    customer_ta: order.customer_ta || '',
    phone: order.phone,
    address: order.address,
    address_ta: order.address_ta || '',
    date: today,
    amount: total,
    paidAmount: advance,
    balance: balance,
    status: billStatus,
    language: language || order.language || 'en',
    items: JSON.parse(JSON.stringify(order.items || [])),
    notes: order.notes || '',
    notes_ta: order.notes_ta || '',
    createdBy: currentUser,
    payments: initialPayments,
    snapshotOrg: JSON.parse(JSON.stringify(getSettings('org'))),
    snapshotBillCfg: JSON.parse(JSON.stringify(getSettings('bill')))
  };

  addItem('bills', newBill);
  incrementBillSequence();

  // Mark order billed
  updateItem('orders', o => o.id === order.id, {
    hasBill: true,
    billId: billId,
    lastUpdated: new Date().toISOString().replace('T', ' ').substring(0, 16)
  });

  logActivity(
    `Bill ${billId} generated from Order ${order.id} for ${order.customer} (₹${total.toLocaleString()}) [${language === 'ta' ? 'Tamil' : 'English'}]`,
    'green',
    billId,
    currentUser,
    'Bills',
    'Bill Generation',
    'Bill'
  );

  return {
    success: true,
    message: `Bill ${billId} successfully generated for Order ${order.id}!`,
    bill: newBill
  };
}

/**
 * Record a payment for an existing bill.
 * Automatically recalculates total paid, balance, updates status, and logs audit activity.
 */
function recordBillPayment(billId, paymentData, currentUser = 'Alex Morgan') {
  const bills = getAll('bills');
  const bill = bills.find(b => b.id === billId);

  if (!bill) {
    return { success: false, message: 'Bill not found.' };
  }

  const payAmt = parseFloat(paymentData.amount);
  if (isNaN(payAmt) || payAmt <= 0) {
    return { success: false, message: 'Payment amount must be greater than zero.' };
  }

  if (payAmt > bill.balance) {
    return {
      success: false,
      message: `Payment amount (₹${payAmt.toLocaleString()}) exceeds the outstanding balance (₹${bill.balance.toLocaleString()}).`
    };
  }

  const newPaymentRecord = {
    id: Date.now(),
    date: paymentData.date || new Date().toISOString().split('T')[0],
    amount: payAmt,
    method: paymentData.method || 'Cash',
    ref: paymentData.ref || '—',
    notes: paymentData.notes || '',
    recordedBy: currentUser
  };

  const currentPayments = Array.isArray(bill.payments) ? [...bill.payments] : [];
  currentPayments.push(newPaymentRecord);

  const totalPaid = currentPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const remainingBalance = Math.max(0, bill.amount - totalPaid);

  let newStatus = 'Unpaid';
  if (remainingBalance <= 0) {
    newStatus = 'Paid';
  } else if (totalPaid > 0) {
    newStatus = 'Partially paid';
  }

  const updatedBill = updateItem('bills', b => b.id === billId, {
    payments: currentPayments,
    paidAmount: totalPaid,
    balance: remainingBalance,
    status: newStatus
  });

  logActivity(
    `Payment of ₹${payAmt.toLocaleString()} recorded for Bill ${billId} (${paymentData.method})`,
    'green',
    billId,
    currentUser,
    'Bills',
    'Payment Recorded',
    'Payment'
  );

  return {
    success: true,
    message: `Payment of ₹${payAmt.toLocaleString()} successfully recorded!`,
    bill: updatedBill
  };
}

async function syncWithSupabase() {
  if (!isSupabaseConfigured()) return;
  try {
    const [customers, products, orders, bills, orgRows, billCfgRows, catRows] = await Promise.all([
      sbSelect('customers', 'select=*&order=id.desc'),
      sbSelect('products', 'select=*&order=id.asc'),
      sbSelect('orders', 'select=*&order=order_date.desc'),
      sbSelect('bills', 'select=*&order=bill_date.desc'),
      sbSelect('organization_settings', 'select=*&limit=1'),
      sbSelect('bill_settings', 'select=*&limit=1'),
      sbSelect('categories', 'select=*&order=priority.asc')
    ]);

    if (customers && customers.length > 0) set(KEYS.customers, customers.map(fromDbCustomer));
    else if (getAll('customers').length > 0) await sbUpsert('customers', getAll('customers').map(toDbCustomer));

    if (products && products.length > 0) set(KEYS.products, products.map(fromDbProduct));
    else if (getAll('products').length > 0) await sbUpsert('products', getAll('products').map(toDbProduct));

    if (orders && orders.length > 0) set(KEYS.orders, orders.map(fromDbOrder));
    else if (getAll('orders').length > 0) await sbUpsert('orders', getAll('orders').map(toDbOrder));

    if (bills && bills.length > 0) set(KEYS.bills, bills.map(fromDbBill));
    else if (getAll('bills').length > 0) await sbUpsert('bills', getAll('bills').map(toDbBill));

    if (orgRows && orgRows.length > 0) set(KEYS.orgSettings, { ...DEFAULT_ORG_SETTINGS, ...fromDbOrgSettings(orgRows[0]) });
    else await sbUpsert('organization_settings', toDbOrgSettings(getSettings('org')));

    if (billCfgRows && billCfgRows.length > 0) set(KEYS.billSettings, { ...DEFAULT_BILL_SETTINGS, ...fromDbBillSettings(billCfgRows[0]) });
    else await sbUpsert('bill_settings', toDbBillSettings(getSettings('bill')));

    if (catRows && catRows.length > 0) {
      const prios = {};
      const taMap = {};
      for (const r of catRows) {
        prios[r.name] = r.priority ?? 99;
        if (r.name_ta) taMap[r.name] = r.name_ta;
      }
      set(KEYS.categoryPriorities, { ...DEFAULT_CATEGORY_PRIORITIES, ...prios });
      set(KEYS.categoryTamil, { ...DEFAULT_CATEGORY_TAMIL_MAP, ...taMap });
    } else {
      syncCategoriesToSupabase();
    }
  } catch (err) {
    console.warn('Supabase initial sync skipped (using local storage):', err.message);
  }
}

export {
  KEYS,
  DEFAULT_UNITS,
  DEFAULT_BILL_SETTINGS,
  DEFAULT_ORG_SETTINGS,
  seedDemoData,
  syncWithSupabase,
  getAll,
  addItem,
  updateItem,
  deleteItem,
  getSettings,
  saveSettings,
  generateNextOrderNumber,
  incrementOrderSequence,
  generateNextBillNumber,
  incrementBillSequence,
  logActivity,
  getCustomerMetrics,
  convertOrderToBill,
  recordBillPayment,
  DEFAULT_CATEGORY_PRIORITIES,
  getCategoryPriorities,
  saveCategoryPriorities,
  getCategoryPriority,
  DEFAULT_CATEGORY_TAMIL_MAP,
  DEFAULT_UNITS_TAMIL_MAP,
  getCategoryTamilMap,
  saveCategoryTamilMap,
  getCategoryTamil,
  getUnitTamil
};
