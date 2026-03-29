require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const SiteConfig = require('../models/SiteConfig');

const PLACEHOLDER_IMAGES = {
  membrane: 'https://placehold.co/600x400/1e3a5f/ffffff?text=RO+Membrane',
  pump: 'https://placehold.co/600x400/1e3a5f/ffffff?text=High+Pressure+Pump',
  vessel: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Pressure+Vessel',
  panel: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Control+Panel',
  softener: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Water+Softener',
  chiller: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Water+Chiller',
  heatpump: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Heat+Pump',
  roplant: 'https://placehold.co/600x400/1e3a5f/ffffff?text=RO+Plant',
  rawpump: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Raw+Water+Pump',
  dosing: 'https://placehold.co/600x400/1e3a5f/ffffff?text=Dosing+System',
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      SiteConfig.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // 1. Create admin
    const admin = await User.create({
      name: 'Admin',
      email: process.env.ADMIN_EMAIL,
      phone: '+91-9999999999',
      password: process.env.ADMIN_PASSWORD,
      role: 'admin',
      customerType: 1,
      companyName: 'WaterTreat Industries',
      isActive: true,
    });
    console.log('✅ Admin created:', admin.email);

    // Create a staff user
    await User.create({
      name: 'Staff Member',
      email: 'staff@watertreat.com',
      phone: '+91-8888888888',
      password: 'staff123',
      role: 'staff',
      customerType: 1,
      isActive: true,
    });
    console.log('✅ Staff user created');

    // Create a sample customer
    await User.create({
      name: 'Rajesh Kumar',
      email: 'rajesh@example.com',
      phone: '+91-7777777777',
      password: 'customer123',
      role: 'customer',
      customerType: 1,
      companyName: 'Kumar Water Solutions',
      gstNumber: '07AABCU9603R1ZP',
      address: {
        line1: '123 Industrial Area',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
      },
      isActive: true,
    });
    console.log('✅ Sample customer created');

    // 2. Create categories
    const categories = await Category.insertMany([
      { name: 'RO Membranes', slug: 'ro-membranes', description: 'Industrial RO membranes from top brands', image: PLACEHOLDER_IMAGES.membrane, sortOrder: 1 },
      { name: 'High Pressure Pumps', slug: 'high-pressure-pumps', description: 'High pressure pumps for RO systems', image: PLACEHOLDER_IMAGES.pump, sortOrder: 2 },
      { name: 'Raw Water Pumps', slug: 'raw-water-pumps', description: 'Raw water feed pumps', image: PLACEHOLDER_IMAGES.rawpump, sortOrder: 3 },
      { name: 'Pressure Vessels', slug: 'pressure-vessels', description: 'FRP and SS pressure vessels', image: PLACEHOLDER_IMAGES.vessel, sortOrder: 4 },
      { name: 'Control Panels', slug: 'control-panels', description: 'Electrical control panels for RO plants', image: PLACEHOLDER_IMAGES.panel, sortOrder: 5 },
      { name: 'Water Softeners', slug: 'water-softeners', description: 'Industrial water softening systems', image: PLACEHOLDER_IMAGES.softener, sortOrder: 6 },
      { name: 'Water Chillers', slug: 'water-chillers', description: 'Industrial water chilling units', image: PLACEHOLDER_IMAGES.chiller, sortOrder: 7 },
      { name: 'Heat Pumps', slug: 'heat-pumps', description: 'Energy efficient heat pump systems', image: PLACEHOLDER_IMAGES.heatpump, sortOrder: 8 },
      { name: 'Complete RO Plants', slug: 'complete-ro-plants', description: 'Fully configured RO plant systems', image: PLACEHOLDER_IMAGES.roplant, sortOrder: 9 },
      { name: 'Dosing Systems', slug: 'dosing-systems', description: 'Chemical dosing pumps and systems', image: PLACEHOLDER_IMAGES.dosing, sortOrder: 10 },
    ]);
    console.log(`✅ ${categories.length} categories created`);

    // Helper to find category by slug
    const cat = (slug) => categories.find((c) => c.slug === slug)._id;

    // 3. Create products
    const products = await Product.insertMany([
      // === STANDARD PRODUCTS ===
      // Membranes
      {
        name: 'Hydranautics ESPA2-LD-4040',
        slug: 'hydranautics-espa2-ld-4040',
        sku: 'MEM-HYD-4040',
        category: cat('ro-membranes'),
        type: 'standard',
        description: 'Hydranautics ESPA2-LD 4040 low-pressure RO membrane. High rejection, energy-efficient performance for industrial water purification.',
        shortDescription: '4040 low-pressure RO membrane by Hydranautics',
        images: [PLACEHOLDER_IMAGES.membrane],
        basePrice: 8500,
        minPrice: 7500,
        specifications: new Map([['Size', '4040'], ['Brand', 'Hydranautics'], ['Type', 'Low Pressure'], ['Flow Rate', '2400 GPD'], ['Rejection', '99.5%']]),
        stock: 50,
        lowStockThreshold: 10,
        isActive: true,
        isFeatured: true,
        tags: ['membrane', 'hydranautics', '4040', 'ro'],
      },
      {
        name: 'Filmtec BW30-4040',
        slug: 'filmtec-bw30-4040',
        sku: 'MEM-FLM-4040',
        category: cat('ro-membranes'),
        type: 'standard',
        description: 'Dow Filmtec BW30-4040 brackish water membrane. Industry standard for commercial and industrial RO systems.',
        shortDescription: 'Dow Filmtec 4040 brackish water membrane',
        images: [PLACEHOLDER_IMAGES.membrane],
        basePrice: 9200,
        minPrice: 8000,
        specifications: new Map([['Size', '4040'], ['Brand', 'Dow Filmtec'], ['Type', 'Brackish Water'], ['Flow Rate', '2400 GPD'], ['Rejection', '99.5%']]),
        stock: 40,
        lowStockThreshold: 8,
        isActive: true,
        isFeatured: true,
        tags: ['membrane', 'filmtec', 'dow', '4040', 'ro'],
      },
      {
        name: 'Vontron ULP21-4040',
        slug: 'vontron-ulp21-4040',
        sku: 'MEM-VON-4040',
        category: cat('ro-membranes'),
        type: 'standard',
        description: 'Vontron ULP21-4040 ultra-low pressure membrane. Cost-effective option for commercial RO plants.',
        shortDescription: 'Vontron 4040 ultra-low pressure membrane',
        images: [PLACEHOLDER_IMAGES.membrane],
        basePrice: 5500,
        minPrice: 4800,
        specifications: new Map([['Size', '4040'], ['Brand', 'Vontron'], ['Type', 'Ultra Low Pressure'], ['Flow Rate', '2200 GPD'], ['Rejection', '99.2%']]),
        stock: 60,
        lowStockThreshold: 10,
        isActive: true,
        tags: ['membrane', 'vontron', '4040', 'ro'],
      },
      // Pumps
      {
        name: 'CRI MH-5E High Pressure Pump',
        slug: 'cri-mh-5e-hp-pump',
        sku: 'PMP-CRI-MH5E',
        category: cat('high-pressure-pumps'),
        type: 'standard',
        description: 'CRI MH-5E multi-stage high pressure pump. Suitable for 500 LPH to 1000 LPH RO systems.',
        shortDescription: 'CRI MH-5E multi-stage HP pump',
        images: [PLACEHOLDER_IMAGES.pump],
        basePrice: 18500,
        minPrice: 16000,
        specifications: new Map([['Brand', 'CRI'], ['Model', 'MH-5E'], ['Power', '2 HP'], ['Flow', '500-1000 LPH'], ['Max Pressure', '15 kg/cm²']]),
        stock: 25,
        lowStockThreshold: 5,
        isActive: true,
        isFeatured: true,
        tags: ['pump', 'cri', 'high-pressure', 'multistage'],
      },
      {
        name: 'Grundfos CRN5-10 HP Pump',
        slug: 'grundfos-crn5-10-hp-pump',
        sku: 'PMP-GRN-CRN510',
        category: cat('high-pressure-pumps'),
        type: 'standard',
        description: 'Grundfos CRN5-10 vertical multistage centrifugal pump. Premium quality for heavy-duty industrial RO applications.',
        shortDescription: 'Grundfos CRN5-10 vertical multistage pump',
        images: [PLACEHOLDER_IMAGES.pump],
        basePrice: 45000,
        minPrice: 40000,
        specifications: new Map([['Brand', 'Grundfos'], ['Model', 'CRN5-10'], ['Power', '3 HP'], ['Flow', '1000-2000 LPH'], ['Max Pressure', '20 kg/cm²']]),
        stock: 10,
        lowStockThreshold: 3,
        isActive: true,
        tags: ['pump', 'grundfos', 'high-pressure', 'premium'],
      },
      // Raw Water Pumps
      {
        name: 'Kirloskar RW-100 Raw Water Pump',
        slug: 'kirloskar-rw-100-pump',
        sku: 'PMP-KIR-RW100',
        category: cat('raw-water-pumps'),
        type: 'standard',
        description: 'Kirloskar RW-100 centrifugal raw water pump. Reliable feed pump for RO pre-treatment systems.',
        shortDescription: 'Kirloskar centrifugal raw water pump',
        images: [PLACEHOLDER_IMAGES.rawpump],
        basePrice: 12000,
        minPrice: 10500,
        specifications: new Map([['Brand', 'Kirloskar'], ['Power', '1.5 HP'], ['Flow', '2000 LPH'], ['Head', '30m']]),
        stock: 30,
        lowStockThreshold: 5,
        isActive: true,
        tags: ['pump', 'kirloskar', 'raw-water', 'feed'],
      },
      // Vessels
      {
        name: '4040 FRP Pressure Vessel (3-Element)',
        slug: '4040-frp-vessel-3elem',
        sku: 'VES-FRP-4040-3',
        category: cat('pressure-vessels'),
        type: 'standard',
        description: 'FRP 4040 pressure vessel, 3-element capacity. Standard vessel for commercial RO systems.',
        shortDescription: '4040 FRP vessel — 3 membrane capacity',
        images: [PLACEHOLDER_IMAGES.vessel],
        basePrice: 6500,
        minPrice: 5500,
        specifications: new Map([['Size', '4040'], ['Material', 'FRP'], ['Capacity', '3 Elements'], ['Max Pressure', '300 PSI']]),
        stock: 35,
        lowStockThreshold: 5,
        isActive: true,
        tags: ['vessel', 'frp', '4040', 'pressure-vessel'],
      },
      // Panels
      {
        name: 'RO Control Panel — 500 LPH',
        slug: 'ro-control-panel-500lph',
        sku: 'PNL-500LPH',
        category: cat('control-panels'),
        type: 'standard',
        description: 'Complete RO control panel for 500 LPH system. Includes DOL starter, pressure gauges, float switch controls.',
        shortDescription: 'Control panel for 500 LPH RO system',
        images: [PLACEHOLDER_IMAGES.panel],
        basePrice: 15000,
        minPrice: 13000,
        specifications: new Map([['Capacity', '500 LPH'], ['Starter', 'DOL'], ['Phase', '3-Phase'], ['Enclosure', 'IP55']]),
        stock: 15,
        lowStockThreshold: 3,
        isActive: true,
        tags: ['panel', 'control', 'electrical', '500lph'],
      },
      // Softeners
      {
        name: 'Industrial Water Softener — 2000 LPH',
        slug: 'water-softener-2000lph',
        sku: 'SFT-2000LPH',
        category: cat('water-softeners'),
        type: 'standard',
        description: 'Automatic industrial water softener, 2000 LPH capacity. FRP vessel with multiport valve and resin bed.',
        shortDescription: '2000 LPH automatic water softener',
        images: [PLACEHOLDER_IMAGES.softener],
        basePrice: 35000,
        minPrice: 30000,
        specifications: new Map([['Capacity', '2000 LPH'], ['Vessel', 'FRP'], ['Valve', 'Multiport Auto'], ['Resin', '100L Cation']]),
        stock: 8,
        lowStockThreshold: 2,
        isActive: true,
        isFeatured: true,
        tags: ['softener', 'water-softener', 'treatment'],
      },
      // Chillers
      {
        name: 'Industrial Water Chiller — 5TR',
        slug: 'water-chiller-5tr',
        sku: 'CHL-5TR',
        category: cat('water-chillers'),
        type: 'standard',
        description: '5-ton industrial water chiller. Air-cooled compressor type, suitable for process cooling applications.',
        shortDescription: '5 TR air-cooled industrial water chiller',
        images: [PLACEHOLDER_IMAGES.chiller],
        basePrice: 185000,
        minPrice: 165000,
        specifications: new Map([['Capacity', '5 TR'], ['Type', 'Air Cooled'], ['Compressor', 'Scroll'], ['Refrigerant', 'R410A']]),
        stock: 4,
        lowStockThreshold: 1,
        isActive: true,
        tags: ['chiller', 'cooling', 'process'],
      },
      // Heat Pumps
      {
        name: 'Commercial Heat Pump — 5000 LPD',
        slug: 'commercial-heat-pump-5000lpd',
        sku: 'HPM-5000LPD',
        category: cat('heat-pumps'),
        type: 'standard',
        description: 'Commercial heat pump water heater. 5000 liters per day capacity, COP 3.5, energy-efficient hot water solution.',
        shortDescription: '5000 LPD commercial heat pump',
        images: [PLACEHOLDER_IMAGES.heatpump],
        basePrice: 225000,
        minPrice: 200000,
        specifications: new Map([['Capacity', '5000 LPD'], ['COP', '3.5'], ['Power', '5 kW'], ['Temperature', '60°C']]),
        stock: 3,
        lowStockThreshold: 1,
        isActive: true,
        tags: ['heat-pump', 'water-heater', 'energy-efficient'],
      },
      // Dosing
      {
        name: 'Antiscalant Dosing Pump',
        slug: 'antiscalant-dosing-pump',
        sku: 'DOS-ASC-001',
        category: cat('dosing-systems'),
        type: 'standard',
        description: 'Electronic antiscalant dosing pump. Precise chemical dosing for RO pre-treatment to prevent membrane scaling.',
        shortDescription: 'Electronic antiscalant dosing pump',
        images: [PLACEHOLDER_IMAGES.dosing],
        basePrice: 8500,
        minPrice: 7000,
        specifications: new Map([['Type', 'Electronic'], ['Flow', '0-10 LPH'], ['Pressure', '7 bar'], ['Chemical', 'Antiscalant']]),
        stock: 20,
        lowStockThreshold: 5,
        isActive: true,
        tags: ['dosing', 'antiscalant', 'chemical'],
      },

      // === CONFIGURABLE PRODUCT ===
      {
        name: 'Complete RO Plant — 500 LPH',
        slug: 'complete-ro-plant-500lph',
        sku: 'ROP-500LPH',
        category: cat('complete-ro-plants'),
        type: 'configurable',
        description: 'Complete 500 LPH industrial RO plant. Custom-configure your membrane brand, pump type, vessel, and panel. Fully assembled and tested before delivery.',
        shortDescription: 'Configurable 500 LPH RO plant system',
        images: [PLACEHOLDER_IMAGES.roplant],
        basePrice: 125000,
        minPrice: 100000,
        isConfigurable: true,
        configOptions: [
          {
            name: 'Membrane Brand',
            options: [
              { label: 'Vontron (Economy)', priceAddon: 0, sku: 'MEM-VON-4040' },
              { label: 'Hydranautics (Standard)', priceAddon: 5000, sku: 'MEM-HYD-4040' },
              { label: 'Dow Filmtec (Premium)', priceAddon: 8000, sku: 'MEM-FLM-4040' },
            ],
          },
          {
            name: 'High Pressure Pump',
            options: [
              { label: 'CRI MH-5E (Standard)', priceAddon: 0, sku: 'PMP-CRI-MH5E' },
              { label: 'Grundfos CRN5-10 (Premium)', priceAddon: 25000, sku: 'PMP-GRN-CRN510' },
            ],
          },
          {
            name: 'Pressure Vessel',
            options: [
              { label: 'FRP 4040 — 3 Element', priceAddon: 0, sku: 'VES-FRP-4040-3' },
              { label: 'SS 4040 — 3 Element', priceAddon: 8000, sku: 'VES-SS-4040-3' },
            ],
          },
          {
            name: 'Control Panel',
            options: [
              { label: 'Basic DOL Panel', priceAddon: 0, sku: 'PNL-500LPH' },
              { label: 'VFD Panel', priceAddon: 12000, sku: 'PNL-500LPH-VFD' },
            ],
          },
        ],
        stock: 5,
        lowStockThreshold: 1,
        isActive: true,
        isFeatured: true,
        tags: ['ro-plant', 'complete', 'configurable', '500lph'],
      },
      {
        name: 'Complete RO Plant — 1000 LPH',
        slug: 'complete-ro-plant-1000lph',
        sku: 'ROP-1000LPH',
        category: cat('complete-ro-plants'),
        type: 'configurable',
        description: 'Complete 1000 LPH industrial RO plant. Choose your membrane brand, pump, vessel, panel, and raw water pump combination.',
        shortDescription: 'Configurable 1000 LPH RO plant system',
        images: [PLACEHOLDER_IMAGES.roplant],
        basePrice: 225000,
        minPrice: 190000,
        isConfigurable: true,
        configOptions: [
          {
            name: 'Membrane Brand',
            options: [
              { label: 'Vontron (Economy)', priceAddon: 0, sku: 'MEM-VON-4040' },
              { label: 'Hydranautics (Standard)', priceAddon: 10000, sku: 'MEM-HYD-4040' },
              { label: 'Dow Filmtec (Premium)', priceAddon: 16000, sku: 'MEM-FLM-4040' },
            ],
          },
          {
            name: 'High Pressure Pump',
            options: [
              { label: 'CRI (Standard)', priceAddon: 0, sku: 'PMP-CRI-MH5E' },
              { label: 'Grundfos (Premium)', priceAddon: 35000, sku: 'PMP-GRN-CRN510' },
            ],
          },
          {
            name: 'Vessel Configuration',
            options: [
              { label: 'FRP Vessels', priceAddon: 0 },
              { label: 'SS Vessels', priceAddon: 20000 },
            ],
          },
          {
            name: 'Control Panel',
            options: [
              { label: 'Basic Panel', priceAddon: 0 },
              { label: 'VFD Panel with HMI', priceAddon: 25000 },
            ],
          },
          {
            name: 'Raw Water Pump',
            options: [
              { label: 'Standard CRI', priceAddon: 0 },
              { label: 'Kirloskar Premium', priceAddon: 5000 },
            ],
          },
        ],
        stock: 3,
        lowStockThreshold: 1,
        isActive: true,
        isFeatured: true,
        tags: ['ro-plant', 'complete', 'configurable', '1000lph'],
      },
    ]);
    console.log(`✅ ${products.length} products created`);

    // 4. Create site config
    await SiteConfig.create({
      upgradeThresholds: { type2: 500000, type3: 2000000 },
      companyDetails: {
        name: 'WaterTreat Industries',
        phone: '+91-XXXXXXXXXX',
        email: 'info@watertreat.com',
        address: 'Industrial Area, Delhi, India',
        gst: '07AABCW1234R1ZP',
      },
      paymentInstructions: {
        upi: 'watertreat@upi',
        bankName: 'State Bank of India',
        accountNumber: '1234567890',
        ifscCode: 'SBIN0001234',
        accountHolder: 'WaterTreat Industries',
      },
    });
    console.log('✅ Site config created');

    console.log('\n🎉 Seeding complete!');
    console.log('Admin login:', process.env.ADMIN_EMAIL, '/', process.env.ADMIN_PASSWORD);
    console.log('Staff login: staff@watertreat.com / staff123');
    console.log('Customer login: rajesh@example.com / customer123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seed();
