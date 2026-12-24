import crypto from 'node:crypto'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { Table, Category, MenuItem, Order } from './models/index.js'

dotenv.config()

const randomToken = () => `tbl_${crypto.randomBytes(6).toString('hex')}`

const TABLES_SEED = [
  { tableNumber: 1, qrToken: 'tbl_ec98a4857d4d', capacity: 2, status: 'available', floor: 'Ground Floor', section: 'Main Dining' },
  { tableNumber: 2, qrToken: 'tbl_a7e80d2c2c06', capacity: 4, status: 'occupied', floor: 'Ground Floor', section: 'Main Dining' },
  { tableNumber: 3, qrToken: 'tbl_c6916d2e3283', capacity: 4, status: 'occupied', floor: 'Ground Floor', section: 'Window Side' },
  { tableNumber: 4, qrToken: 'tbl_e6d2fd12b9c2', capacity: 6, status: 'reserved', floor: 'First Floor', section: 'Family Lounge' },
  // Matches client/src/data/mockData.js and App.jsx placeholder link
  { tableNumber: 5, qrToken: 'tbl_8f7a92', capacity: 4, status: 'occupied', floor: 'Ground Floor', section: 'Main Dining' },
  { tableNumber: 6, qrToken: 'tbl_4b2c91a8d3e1', capacity: 2, status: 'available', floor: 'First Floor', section: 'Terrace' },
  { tableNumber: 7, qrToken: 'tbl_9d3f71c4a2b8', capacity: 8, status: 'cleaning', floor: 'First Floor', section: 'Private Dining' },
  { tableNumber: 8, qrToken: 'tbl_6e1a58b2f0c4', capacity: 4, status: 'available', floor: 'First Floor', section: 'Terrace' },
  { tableNumber: 9, qrToken: 'tbl_7c5d29a1e8f3', capacity: 4, status: 'available', floor: 'Ground Floor', section: 'Window Side' },
]

// All 17 menu categories
const CATEGORIES_SEED = [
  { name: 'Biryani & Beyond', image: '', isActive: true },
  { name: 'Veg Tandoori Starters', image: '', isActive: true },
  { name: 'Non Veg Tandoori Starters', image: '', isActive: true },
  { name: 'Freshness & Mind Chillers', image: '', isActive: true },
  { name: 'Quick Bites Veg', image: '', isActive: true },
  { name: 'Chinese Soup', image: '', isActive: true },
  { name: 'Oriental Veg Starter', image: '', isActive: true },
  { name: 'Oriental Non Veg Starter', image: '', isActive: true },
  { name: 'Egg', image: '', isActive: true },
  { name: 'Rice and Noodles', image: '', isActive: true },
  { name: 'Veg Delight', image: '', isActive: true },
  { name: 'Non Veg Main Course', image: '', isActive: true },
  { name: 'Mitthas', image: '', isActive: true },
  { name: 'Indian Bread', image: '', isActive: true },
  { name: 'Rice Classic', image: '', isActive: true },
  { name: 'Dals', image: '', isActive: true },
  { name: 'Party Pack', image: '', isActive: true },
]

// Curated subset of menu items (55 items across 17 categories)
const MENU_ITEMS_SEED = [
  // Biryani & Beyond
  {
    name: 'Veg Dum Biryani',
    price: 190,
    description: 'Half portion (1–2 serves). Signature slow-cooked spiced vegetable dum biryani.',
    image: '',
    categoryName: 'Biryani & Beyond',
    isAvailable: true,
    prepTime: 20,
  },
  {
    name: 'Egg Biryani',
    price: 180,
    description: 'Half portion (1–2 serves). Aromatic basmati rice layered with masala eggs.',
    image: '',
    categoryName: 'Biryani & Beyond',
    isAvailable: true,
    prepTime: 20,
  },
  {
    name: 'Murgh Dum Biryani',
    price: 290,
    description: 'Half portion (1–2 serves). House-special chicken dum biryani.',
    image: '',
    categoryName: 'Biryani & Beyond',
    isAvailable: true,
    prepTime: 25,
  },
  {
    name: 'Gosht Dum Biryani',
    price: 390,
    description: 'Half portion (1–2 serves). Slow-cooked tender mutton dum biryani.',
    image: '',
    categoryName: 'Biryani & Beyond',
    isAvailable: true,
    prepTime: 30,
  },

  // Veg Tandoori Starters
  {
    name: 'Lazeez Paneer Tikka (Full)',
    price: 270,
    description: 'Char-grilled marinated paneer cubes.',
    image: '',
    categoryName: 'Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Veg Sheekh Kabab',
    price: 260,
    description: 'Spiced minced vegetable skewers roasted in the tandoor.',
    image: '',
    categoryName: 'Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Mushroom Tikka',
    price: 260,
    description: 'Smoky tandoori mushrooms marinated in yogurt and spices.',
    image: '',
    categoryName: 'Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 15,
  },

  // Non Veg Tandoori Starters
  {
    name: 'Murgh Tandoori (Half)',
    price: 250,
    description: 'Classic half tandoori chicken marinated in red spices.',
    image: '',
    categoryName: 'Non Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 20,
  },
  {
    name: 'Murgh Angara Kabab',
    price: 320,
    description: 'Fiery charcoal-smoked boneless chicken kebabs.',
    image: '',
    categoryName: 'Non Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 18,
  },
  {
    name: 'Murgh Sheekh Kabab',
    price: 330,
    description: 'Juicy minced chicken skewers cooked in the clay oven.',
    image: '',
    categoryName: 'Non Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 18,
  },
  {
    name: 'Lazeez Murgh Tikka',
    price: 310,
    description: 'Signature house-spiced chicken tikka.',
    image: '',
    categoryName: 'Non Veg Tandoori Starters',
    isAvailable: true,
    prepTime: 18,
  },

  // Freshness & Mind Chillers
  {
    name: 'Virgin Mojito',
    price: 150,
    description: 'Refreshing mint, lime, and sparkling soda mocktail.',
    image: '',
    categoryName: 'Freshness & Mind Chillers',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'Blue Heaven',
    price: 140,
    description: 'Chilled blue curacao citrus cooler.',
    image: '',
    categoryName: 'Freshness & Mind Chillers',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'Fruit Punch',
    price: 180,
    description: 'Signature creamy mixed fruit chiller.',
    image: '',
    categoryName: 'Freshness & Mind Chillers',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'Mineral Water',
    price: 25,
    description: 'Packaged drinking water.',
    image: '',
    categoryName: 'Freshness & Mind Chillers',
    isAvailable: true,
    prepTime: 1,
  },

  // Quick Bites Veg
  {
    name: 'Masala Papad',
    price: 40,
    description: 'Crispy papad topped with spiced onion and tomato.',
    image: '',
    categoryName: 'Quick Bites Veg',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'French Fries / Peri Peri',
    price: 150,
    description: 'Golden crispy fries, salted or peri peri spiced.',
    image: '',
    categoryName: 'Quick Bites Veg',
    isAvailable: true,
    prepTime: 10,
  },

  // Chinese Soup
  {
    name: 'Manchow Soup (Veg)',
    price: 120,
    description: 'Hot and spicy soy-garlic vegetable soup with crispy noodles.',
    image: '',
    categoryName: 'Chinese Soup',
    isAvailable: true,
    prepTime: 10,
  },
  {
    name: 'Sweet Corn Soup (Veg)',
    price: 140,
    description: 'Mildly spiced comforting sweet corn vegetable soup.',
    image: '',
    categoryName: 'Chinese Soup',
    isAvailable: true,
    prepTime: 10,
  },
  {
    name: 'Manchow Soup (Chicken)',
    price: 140,
    description: 'Hot and spicy soy-garlic chicken soup with crispy noodles.',
    image: '',
    categoryName: 'Chinese Soup',
    isAvailable: true,
    prepTime: 12,
  },

  // Oriental Veg Starter
  {
    name: 'Veg Manchurian Dry',
    price: 190,
    description: 'Crispy vegetable dumplings tossed in savory Manchurian sauce.',
    image: '',
    categoryName: 'Oriental Veg Starter',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Paneer Chilly Dry',
    price: 230,
    description: 'Wok-tossed cottage cheese with peppers, onions, and green chili.',
    image: '',
    categoryName: 'Oriental Veg Starter',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Veg Crispy',
    price: 220,
    description: 'Crunchy battered mixed vegetables in tangy chili-garlic glaze.',
    image: '',
    categoryName: 'Oriental Veg Starter',
    isAvailable: true,
    prepTime: 15,
  },

  // Oriental Non Veg Starter
  {
    name: 'Chicken Lollipop (Full)',
    price: 260,
    description: 'Crispy fried chicken drumettes served with schezwan dip.',
    image: '',
    categoryName: 'Oriental Non Veg Starter',
    isAvailable: true,
    prepTime: 18,
  },
  {
    name: 'Chicken Crispy',
    price: 280,
    description: 'Shredded crispy chicken tossed in spicy garlic sauce.',
    image: '',
    categoryName: 'Oriental Non Veg Starter',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Chicken Chilly',
    price: 260,
    description: 'Indo-Chinese wok-tossed chicken with capsicum and green chilies.',
    image: '',
    categoryName: 'Oriental Non Veg Starter',
    isAvailable: true,
    prepTime: 15,
  },

  // Egg
  {
    name: 'Egg Omelette',
    price: 110,
    description: 'Fluffy masala omelette with onion, tomato, and coriander.',
    image: '',
    categoryName: 'Egg',
    isAvailable: true,
    prepTime: 8,
  },
  {
    name: 'Egg Curry',
    price: 180,
    description: 'Boiled eggs simmered in rich onion-tomato masala gravy.',
    image: '',
    categoryName: 'Egg',
    isAvailable: true,
    prepTime: 15,
  },

  // Rice and Noodles
  {
    name: 'Veg Fried Rice',
    price: 190,
    description: 'Wok-tossed steamed rice with fresh veggies and light soy.',
    image: '',
    categoryName: 'Rice and Noodles',
    isAvailable: true,
    prepTime: 12,
  },
  {
    name: 'Chicken Schezwan Fried Rice',
    price: 260,
    description: 'Spicy schezwan fried rice tossed with tender chicken.',
    image: '',
    categoryName: 'Rice and Noodles',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Veg Hakka Noodles',
    price: 190,
    description: 'Classic stir-fried noodles with crunchy vegetables.',
    image: '',
    categoryName: 'Rice and Noodles',
    isAvailable: true,
    prepTime: 12,
  },
  {
    name: 'Chicken Triple Rice',
    price: 310,
    description: 'Schezwan rice and noodles served with spicy chicken gravy.',
    image: '',
    categoryName: 'Rice and Noodles',
    isAvailable: true,
    prepTime: 18,
  },

  // Veg Delight
  {
    name: 'Veg Kadai',
    price: 230,
    description: 'Mixed vegetables cooked with bell peppers in kadai masala.',
    image: '',
    categoryName: 'Veg Delight',
    isAvailable: true,
    prepTime: 18,
  },
  {
    name: 'Paneer Tikka Masala',
    price: 250,
    description: 'Grilled paneer tikka simmered in spiced tomato gravy.',
    image: '',
    categoryName: 'Veg Delight',
    isAvailable: true,
    prepTime: 20,
  },
  {
    name: 'Paneer Butter Masala',
    price: 250,
    description: 'Soft paneer cubes in a creamy buttery tomato gravy.',
    image: '',
    categoryName: 'Veg Delight',
    isAvailable: true,
    prepTime: 18,
  },
  {
    name: 'Tawa Bhaji',
    price: 260,
    description: 'House-special spiced vegetables seared on a hot tawa.',
    image: '',
    categoryName: 'Veg Delight',
    isAvailable: true,
    prepTime: 18,
  },

  // Non Veg Main Course
  {
    name: 'Matka Murgh',
    price: 340,
    description: 'House-special chicken slow-cooked in a clay pot.',
    image: '',
    categoryName: 'Non Veg Main Course',
    isAvailable: true,
    prepTime: 25,
  },
  {
    name: 'Murgh Masala',
    price: 290,
    description: 'Classic chicken curry in aromatic onion-tomato gravy.',
    image: '',
    categoryName: 'Non Veg Main Course',
    isAvailable: true,
    prepTime: 20,
  },
  {
    name: 'Butter Chicken (Half)',
    price: 380,
    description: 'Tandoori chicken simmered in rich, creamy makhani gravy.',
    image: '',
    categoryName: 'Non Veg Main Course',
    isAvailable: true,
    prepTime: 22,
  },
  {
    name: 'Mutton Masala',
    price: 460,
    description: 'Tender mutton slow-cooked in bold Indian spices.',
    image: '',
    categoryName: 'Non Veg Main Course',
    isAvailable: true,
    prepTime: 30,
  },

  // Mitthas
  {
    name: 'Rabdi With Jamun',
    price: 190,
    description: 'Warm gulab jamun served with chilled thickened rabdi.',
    image: '',
    categoryName: 'Mitthas',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'Matka Kulfi',
    price: 130,
    description: 'Traditional creamy kulfi set in an earthen pot.',
    image: '',
    categoryName: 'Mitthas',
    isAvailable: true,
    prepTime: 3,
  },
  {
    name: 'Gajar Halwa',
    price: 160,
    description: 'Slow-cooked sweet carrot pudding garnished with nuts.',
    image: '',
    categoryName: 'Mitthas',
    isAvailable: true,
    prepTime: 5,
  },

  // Indian Bread
  {
    name: 'Butter Roti',
    price: 30,
    description: 'Whole wheat tandoori flatbread brushed with butter.',
    image: '',
    categoryName: 'Indian Bread',
    isAvailable: true,
    prepTime: 5,
  },
  {
    name: 'Butter Naan',
    price: 50,
    description: 'Soft leavened tandoori naan finished with butter.',
    image: '',
    categoryName: 'Indian Bread',
    isAvailable: true,
    prepTime: 6,
  },
  {
    name: 'Lachha Paratha',
    price: 50,
    description: 'Flaky multi-layered whole wheat paratha.',
    image: '',
    categoryName: 'Indian Bread',
    isAvailable: true,
    prepTime: 8,
  },
  {
    name: 'Butter Garlic Naan',
    price: 80,
    description: 'Tandoori naan topped with minced garlic and butter.',
    image: '',
    categoryName: 'Indian Bread',
    isAvailable: true,
    prepTime: 7,
  },

  // Rice Classic
  {
    name: 'Jeera Rice (Full)',
    price: 150,
    description: 'Fragrant basmati rice tempered with roasted cumin seeds.',
    image: '',
    categoryName: 'Rice Classic',
    isAvailable: true,
    prepTime: 10,
  },
  {
    name: 'Dal Khichdi Tadka',
    price: 180,
    description: 'Comforting rice and lentil khichdi finished with ghee tadka.',
    image: '',
    categoryName: 'Rice Classic',
    isAvailable: true,
    prepTime: 15,
  },
  {
    name: 'Veg Pulav',
    price: 170,
    description: 'Spiced basmati rice cooked with seasonal vegetables.',
    image: '',
    categoryName: 'Rice Classic',
    isAvailable: true,
    prepTime: 15,
  },

  // Dals
  {
    name: 'Dal Tadka',
    price: 150,
    description: 'Yellow lentils tempered with garlic, cumin, and red chilies.',
    image: '',
    categoryName: 'Dals',
    isAvailable: true,
    prepTime: 12,
  },
  {
    name: 'Dal Makhani',
    price: 180,
    description: 'Slow-simmered black lentils enriched with butter and cream.',
    image: '',
    categoryName: 'Dals',
    isAvailable: true,
    prepTime: 18,
  },

  // Party Pack (pre-order only, 3 hrs in advance)
  {
    name: 'Veg Dum Biryani (1 kg)',
    price: 1099,
    description: 'Pre-order (3 hrs in advance). 1 kg rice + 1 kg veg dum biryani.',
    image: '',
    categoryName: 'Party Pack',
    isAvailable: true,
    prepTime: 180,
  },
  {
    name: 'Murgh Dum Biryani (1 kg)',
    price: 1399,
    description: 'Pre-order (3 hrs in advance). 1 kg rice + 1 kg chicken dum biryani.',
    image: '',
    categoryName: 'Party Pack',
    isAvailable: true,
    prepTime: 180,
  },
  {
    name: 'Gosht Dum Biryani (1 kg)',
    price: 1949,
    description: 'Pre-order (3 hrs in advance). 1 kg rice + 1 kg mutton dum biryani.',
    image: '',
    categoryName: 'Party Pack',
    isAvailable: true,
    prepTime: 180,
  },
]

async function seed() {
  try {
    await connectDB()

    // Ensure indexes are synced before seeding
    await Promise.all([
      Table.syncIndexes(),
      Category.syncIndexes(),
      MenuItem.syncIndexes(),
      Order.syncIndexes(),
    ])

    // 1. Seed Tables (idempotent by tableNumber, preserve existing qrToken)
    const tableDocs = []
    for (const table of TABLES_SEED) {
      const doc = await Table.findOneAndUpdate(
        { tableNumber: table.tableNumber },
        {
          $set: {
            capacity: table.capacity,
            status: table.status,
            floor: table.floor,
            section: table.section,
          },
          $setOnInsert: { qrToken: table.qrToken ?? randomToken() },
        },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      tableDocs.push(doc)
    }

    // 2. Seed Categories
    const categoryMap = new Map()
    for (const category of CATEGORIES_SEED) {
      const doc = await Category.findOneAndUpdate(
        { name: category.name },
        { $set: { image: category.image, isActive: category.isActive } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      categoryMap.set(doc.name, doc)
    }

    // 3. Seed MenuItems
    const menuDocs = []
    for (const item of MENU_ITEMS_SEED) {
      const category = categoryMap.get(item.categoryName)
      const doc = await MenuItem.findOneAndUpdate(
        { name: item.name },
        {
          $set: {
            price: item.price,
            description: item.description,
            image: item.image,
            categoryId: category._id,
            isAvailable: item.isAvailable,
            prepTime: item.prepTime,
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      menuDocs.push(doc)
    }

    // 4. Remove old placeholder categories/menu items not in this seed
    const validCategoryNames = CATEGORIES_SEED.map((c) => c.name)
    const validMenuItemNames = MENU_ITEMS_SEED.map((m) => m.name)
    const removedItems = await MenuItem.deleteMany({ name: { $nin: validMenuItemNames } })
    const removedCategories = await Category.deleteMany({ name: { $nin: validCategoryNames } })

    console.log(
      `Seed complete: ${tableDocs.length} tables, ${categoryMap.size} categories, ${menuDocs.length} menu items.`,
    )
    if (removedCategories.deletedCount || removedItems.deletedCount) {
      console.log(
        `Cleaned up ${removedCategories.deletedCount} old categories and ${removedItems.deletedCount} old menu items.`,
      )
    }
    console.log('Tables:')
    for (const t of tableDocs) {
      console.log(`  Table ${t.tableNumber} -> /table/${t.qrToken} (capacity: ${t.capacity}, status: ${t.status})`)
    }
  } catch (err) {
    console.error('Seed failed:', err)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seed()
