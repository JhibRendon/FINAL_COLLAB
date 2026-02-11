import fetch from "node-fetch";

async function testLogin() {
  try {
    const response = await fetch("http://localhost:50001/api/superadmin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "jhibjhib7@gmail.com",
        password: "Jhib@1234", // You'll need to provide the correct password
      }),
    });

    const data = await response.json();
    console.log("\n📊 Login Response:\n");
    console.log(JSON.stringify(data, null, 2));

    if (data.admin) {
      console.log("\n🔍 Key Fields:");
      console.log(`   tierLevel: ${data.admin.tierLevel}`);
      console.log(`   permissionCount: ${data.admin.permissionCount}`);
      console.log(`   permissions: ${data.admin.permissions.length}`);
      console.log(`   accessLevel: ${data.admin.accessLevel}`);
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

testLogin();
