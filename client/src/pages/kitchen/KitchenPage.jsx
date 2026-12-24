import React, { useState , useEffect} from "react";
import "./KitchenPage.css";

const mockOrders = [
  {
    id: 101,
    table: 5,
    createdAt: Date.now() - 2 * 60 * 1000,
    status: "New",
    items: [
      { name: "Veg Dum Biryani", quantity: 2 },
      { name: "Cold Coffee", quantity: 1 },
    ],
    instructions: "Less spicy",
  },
  {
    id: 102,
    table: 3,
    createdAt: Date.now() - 2 * 60 * 1000,
    status: "Preparing",
    items: [
      { name: "Paneer Pizza", quantity: 1 },
      { name: "French Fries", quantity: 2 },
    ],
    instructions: "Extra cheese",
  },
  {
    id: 103,
    table: 2,
    createdAt: Date.now() - 2 * 60 * 1000,
    status: "Ready",
    items: [
      { name: "Masala Dosa", quantity: 2 },
    ],
    instructions: "Serve hot",
  },
];

function KitchenPage() {
  const [orders, setOrders] = useState(mockOrders);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
  const timer = setInterval(() => {
    setNow(Date.now());
  }, 1000);

  return () => clearInterval(timer);
  }, []);

  function updateStatus(orderId, newStatus) {
  setOrders((previousOrders) =>
    previousOrders.map((order) =>
      order.id === orderId
        ? {
            ...order,
            status: newStatus,
            statusChangedAt: Date.now(),
          }
        : order
    )
  );
  }
  
  function getWaitingTime(order) {
  const startTime = order.statusChangedAt || order.createdAt;

  const difference = Math.floor((now - startTime) / 1000);

  const minutes = Math.floor(difference / 60);
  const seconds = difference % 60;

  return `${minutes}m ${seconds}s`;
 }
  return (
    <div className="kitchen-page">

      <header className="kitchen-header">
      <p className="kitchen-label">QUICKSERVE · KITCHEN</p>

      <div className="header-center">
        <h1>Kitchen Display</h1>
       <p>Behind Every Great Dining Experience Is a Kitchen That Never Stops Creating Excellence.</p>
      </div>

        <div className="live-status">
          <span></span> LIVE ORDERS
        </div>
      </header>

      <div className="order-columns">

        {["New", "Preparing", "Ready"].map((status) => (
          <section className="order-column" key={status}>

            <div className="column-heading">
              <h2>{status} Orders</h2>

              <span>
                {orders.filter((order) => order.status === status).length}
              </span>
            </div>

            {orders.filter((order) => order.status === status).length === 0 ? (
              <p className="empty-message">
              No {status.toLowerCase()} orders at the moment.
              </p>
              ) : (
              orders
              .filter((order) => order.status === status)
              .map((order) => (

                <div className="order-card" key={order.id}>

                  <div className="order-card-header">
                    <div>
                      <p>ORDER #{order.id}</p>
                      <h3>Table {order.table}</h3>
                    </div>

                    <span className="order-timer">
  ⏱                 {getWaitingTime(order)}
                    </span>
                  </div>
                  <div className={`priority-badge ${
                    (now - (order.statusChangedAt || order.createdAt)) / 60000 < 5
                     ? "on-time"
                     : (now - (order.statusChangedAt || order.createdAt)) / 60000 < 10
                     ? "taking-long"
                     : "delayed"
                  }`}>
                    {(now - (order.statusChangedAt || order.createdAt)) / 60000 < 5
                     ? "● ON TIME"
                     : (now - (order.statusChangedAt || order.createdAt)) / 60000 < 10
                     ? "● TAKING LONG"
                     : "● DELAYED"}
                  </div>

                  <div className="order-items">
                    {order.items.map((item, index) => (
                      <div className="order-item" key={index}>
                        <span>{item.name}</span>
                        <strong>× {item.quantity}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="instructions">
                    <small>Special Instructions</small>
                    <p>{order.instructions || "No special instructions"}</p>
                  </div>

                  {status === "New" && (
                    <button
                      onClick={() => updateStatus(order.id, "Preparing")}
                    >
                      Start Preparing
                    </button>
                  )}

                  {status === "Preparing" && (
                    <button
                      onClick={() => updateStatus(order.id, "Ready")}
                    >
                      Mark as Ready
                    </button>
                  )}

                  {status === "Ready" && (
                    <p className="ready-message">✓ Order Ready</p>
                  )}

                </div>
              ))
            )}

          </section>
        ))}

      </div>
    </div>
  );
}

export default KitchenPage;