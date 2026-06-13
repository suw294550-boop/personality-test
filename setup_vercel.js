var fs = require("fs");
var path = require("path");
var base = "D:\\文件\\New project\\personality-test";

// ======== 1. Create api/paypal.js (Vercel Serverless) ========
var paypalFn = [
  "const https = require(\"https\");",
  "const PAYPAL_API = \"api-m.paypal.com\";",
  "",
  "function getPayPalToken() {",
  "  return new Promise((resolve, reject) => {",
  "    var auth = Buffer.from(process.env.PAYPAL_CLIENT_ID + \":\" + process.env.PAYPAL_CLIENT_SECRET).toString(\"base64\");",
  "    var postData = \"grant_type=client_credentials\";",
  "    var req = https.request({",
  "      hostname: PAYPAL_API, path: \"/v1/oauth2/token\", method: \"POST\",",
  "      headers: { Authorization: \"Basic \" + auth, \"Content-Type\": \"application/x-www-form-urlencoded\" }",
  "    }, (res) => { var d = \"\"; res.on(\"data\", (c) => d += c); res.on(\"end\", () => resolve(JSON.parse(d).access_token)); });",
  "    req.on(\"error\", reject); req.write(postData); req.end();",
  "  });",
  "}",
  "",
  "function createPayPalOrder(token) {",
  "  return new Promise((resolve, reject) => {",
  "    var data = JSON.stringify({ intent: \"CAPTURE\", purchase_units: [{ amount: { currency_code: \"USD\", value: \"0.01\" }, description: \"\u604B\u7231\u4EBA\u683C\u5149\u8C31\u6D4B\u8BD5\u62A5\u544A\" }] });",
  "    var req = https.request({",
  "      hostname: PAYPAL_API, path: \"/v2/checkout/orders\", method: \"POST\",",
  "      headers: { Authorization: \"Bearer \" + token, \"Content-Type\": \"application/json\" }",
  "    }, (res) => { var d = \"\"; res.on(\"data\", (c) => d += c); res.on(\"end\", () => resolve(JSON.parse(d))); });",
  "    req.on(\"error\", reject); req.write(data); req.end();",
  "  });",
  "}",
  "",
  "function capturePayPalOrder(token, orderId) {",
  "  return new Promise((resolve, reject) => {",
  "    var req = https.request({",
  "      hostname: PAYPAL_API, path: \"/v2/checkout/orders/\" + orderId + \"/capture\", method: \"POST\",",
  "      headers: { Authorization: \"Bearer \" + token, \"Content-Type\": \"application/json\" }",
  "    }, (res) => { var d = \"\"; res.on(\"data\", (c) => d += c); res.on(\"end\", () => resolve(JSON.parse(d))); });",
  "    req.on(\"error\", reject); req.end();",
  "  });",
  "}",
  "",
  "module.exports = async (req, res) => {",
  "  res.setHeader(\"Access-Control-Allow-Origin\", \"*\");",
  "  res.setHeader(\"Access-Control-Allow-Methods\", \"POST, OPTIONS\");",
  "  res.setHeader(\"Access-Control-Allow-Headers\", \"Content-Type\");",
  "  if (req.method === \"OPTIONS\") return res.status(200).end();",
  "  if (req.method !== \"POST\") return res.status(405).json({ error: \"Method not allowed\" });",
  "  try {",
  "    var token = await getPayPalToken();",
  "    if (req.body.action === \"create-order\") {",
  "      var order = await createPayPalOrder(token);",
  "      return res.json({ id: order.id });",
  "    }",
  "    if (req.body.action === \"capture-order\") {",
  "      var capture = await capturePayPalOrder(token, req.body.orderID);",
  "      var ok = capture.status === \"COMPLETED\" || (capture.purchase_units && capture.purchase_units[0].payments.captures[0].status === \"COMPLETED\");",
  "      if (ok) return res.json({ status: \"COMPLETED\", paymentId: \"PAYPAL_\" + req.body.orderID });",
  "      return res.status(400).json({ error: \"Payment not completed\" });",
  "    }",
  "    return res.status(400).json({ error: \"Invalid action\" });",
  "  } catch (e) {",
  "    return res.status(500).json({ error: e.message });",
  "  }",
  "};"
].join("\n");

fs.writeFileSync(path.join(base, "api", "paypal.js"), paypalFn, "utf8");
console.log("Created api/paypal.js");

// ======== 2. Create vercel.json ========
var vercel = JSON.stringify({
  "version": 2,
  "rewrites": [
    { "source": "/(.*)", "destination": "/$1" }
  ]
}, null, 2);
fs.writeFileSync(path.join(base, "vercel.json"), vercel, "utf8");
console.log("Created vercel.json");

// ======== 3. Copy and modify index.html ========
var srcHtml = fs.readFileSync("D:\\文件\\New project\\payment-server\\public\\index.html", "utf8");

// Update API endpoints to match Vercel structure
srcHtml = srcHtml.replace('/api/paypal/create-order', '/api/paypal');
srcHtml = srcHtml.replace('/api/paypal/capture-order', '/api/paypal');

// Find the create-order fetch and update it to use action
srcHtml = srcHtml.replace(
  'fetch("/api/paypal",{method:"POST"}).then(function(r){return r.json()}).then(function(d){return d.id})',
  'fetch("/api/paypal",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"create-order"})}).then(function(r){return r.json()}).then(function(d){return d.id})'
);

// Find the capture-order fetch and update it
srcHtml = srcHtml.replace(
  'body:JSON.stringify({orderID:data.orderID})',
  'body:JSON.stringify({action:"capture-order",orderID:data.orderID})'
);

fs.writeFileSync(path.join(base, "index.html"), srcHtml, "utf8");
console.log("Created index.html (" + srcHtml.length + " bytes)");

// ======== 4. Update package.json ========
var pkg = JSON.parse(fs.readFileSync(path.join(base, "package.json"), "utf8"));
// Vercel needs no special scripts for simple projects
fs.writeFileSync(path.join(base, "package.json"), JSON.stringify(pkg, null, 2), "utf8");
console.log("Updated package.json");

// ======== 5. Create .gitignore ========
fs.writeFileSync(path.join(base, ".gitignore"), "node_modules\n.env\n.DS_Store\n", "utf8");
console.log("Created .gitignore");

console.log("\n=== Vercel \u9879\u76EE\u5B8C\u6210 ===");
console.log("\u6587\u4EF6\u7ED3\u6784:");
console.log("personality-test/");
console.log("  \u251C\u2500\u2500 api/paypal.js   - PayPal \u670D\u52A1\u5668\u65E0\u5173\u51FD\u6570");
console.log("  \u251C\u2500\u2500 index.html      - \u6D4B\u8BD5\u9875\u9762");
console.log("  \u251C\u2500\u2500 vercel.json      - Vercel \u914D\u7F6E");
console.log("  \u251C\u2500\u2500 .gitignore");
console.log("  \u2514\u2500\u2500 package.json");
