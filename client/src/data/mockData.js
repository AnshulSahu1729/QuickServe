// client/src/data/mockData.js
export const MOCK_TABLE = {
  _id: "t5",
  tableNumber: 5,
  qrToken: "tbl_8f7a92",
};

export const MOCK_MENU = [
  { _id: "m1", name: "Beef Burger", price: 890, category: "Burgers", isAvailable: true },
  { _id: "m2", name: "Seekh Roll", price: 590, category: "Rolls", isAvailable: true },
  { _id: "m3", name: "Chicken Karahi", price: 1450, category: "Mains", isAvailable: true },
  { _id: "m4", name: "Mint Lemonade", price: 290, category: "Drinks", isAvailable: true },
];

export const MOCK_ORDERS = [
  {
    _id: "ord_101",
    orderNumber: "#101",
    tableNumber: 5,
    totalAmount: 2793,
    orderStatus: "PREPARING",
    paymentStatus: "PENDING",
    estMinutes: "15-20",
    items: [
      { menuItemId: "m1", name: "Beef Burger", price: 890, quantity: 1 },
      { menuItemId: "m3", name: "Chicken Karahi", price: 1450, quantity: 1 },
      { menuItemId: "m4", name: "Mint Lemonade", price: 290, quantity: 1 },
    ],
  },
];
