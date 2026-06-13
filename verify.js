var fs = require("fs");
var c = fs.readFileSync("D:\\文件\\New project\\personality-test\\index.html","utf8");
console.log("Has /api/paypal: " + c.includes("/api/paypal"));
console.log("Has live client ID: " + c.includes("AaVqwyKMp56I"));
console.log("Has payment guard: " + c.includes("__paymentVerified"));
console.log("Has Alipay: " + c.includes("支付宝"));
console.log("Has WeChat: " + c.includes("微信"));
console.log("Has only PayPal: " + (c.includes("PayPal") && !c.includes("支付宝") && !c.includes("微信")));
console.log("Size: " + c.length + " bytes");
