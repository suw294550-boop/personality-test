const https = require("https");
const PAYPAL_API = "api-m.paypal.com";

function getPayPalToken() {
  return new Promise((resolve, reject) => {
    var auth = Buffer.from(process.env.PAYPAL_CLIENT_ID + ":" + process.env.PAYPAL_CLIENT_SECRET).toString("base64");
    var postData = "grant_type=client_credentials";
    var req = https.request({
      hostname: PAYPAL_API, path: "/v1/oauth2/token", method: "POST",
      headers: { Authorization: "Basic " + auth, "Content-Type": "application/x-www-form-urlencoded" }
    }, (res) => { var d = ""; res.on("data", (c) => d += c); res.on("end", () => resolve(JSON.parse(d).access_token)); });
    req.on("error", reject); req.write(postData); req.end();
  });
}

function createPayPalOrder(token) {
  return new Promise((resolve, reject) => {
    var data = JSON.stringify({ intent: "CAPTURE", purchase_units: [{ amount: { currency_code: "USD", value: "0.01" }, description: "恋爱人格光谱测试报告" }] });
    var req = https.request({
      hostname: PAYPAL_API, path: "/v2/checkout/orders", method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }
    }, (res) => { var d = ""; res.on("data", (c) => d += c); res.on("end", () => resolve(JSON.parse(d))); });
    req.on("error", reject); req.write(data); req.end();
  });
}

function capturePayPalOrder(token, orderId) {
  return new Promise((resolve, reject) => {
    var req = https.request({
      hostname: PAYPAL_API, path: "/v2/checkout/orders/" + orderId + "/capture", method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }
    }, (res) => { var d = ""; res.on("data", (c) => d += c); res.on("end", () => resolve(JSON.parse(d))); });
    req.on("error", reject); req.end();
  });
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    var token = await getPayPalToken();
    if (req.body.action === "create-order") {
      var order = await createPayPalOrder(token);
      return res.json({ id: order.id });
    }
    if (req.body.action === "capture-order") {
      var capture = await capturePayPalOrder(token, req.body.orderID);
      var ok = capture.status === "COMPLETED" || (capture.purchase_units && capture.purchase_units[0].payments.captures[0].status === "COMPLETED");
      if (ok) return res.json({ status: "COMPLETED", paymentId: "PAYPAL_" + req.body.orderID });
      return res.status(400).json({ error: "Payment not completed" });
    }
    return res.status(400).json({ error: "Invalid action" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};