import axios from 'axios';
import chalk from 'chalk';

const API_URL = 'http://localhost:5000/api';

console.log(chalk.blue('\n═══════════════════════════════════════════════════════════'));
console.log(chalk.blue('   CONCURRENCY CONTROL TEST - SIMPLE VERSION'));
console.log(chalk.blue('═══════════════════════════════════════════════════════════\n'));

async function runTest() {
  try {
    // Step 1: Check if server is running
    console.log(chalk.yellow('[1/4] Checking if server is running...'));
    try {
      await axios.get(`${API_URL}/donor/campaigns`, { timeout: 5000 });
      console.log(chalk.green('✓ Server is running\n'));
    } catch (error) {
      console.log(chalk.red('✗ Server is not running on localhost:5000'));
      console.log(chalk.yellow('Please start the server first: npm run dev\n'));
      process.exit(1);
    }

    // Step 2: Get a campaign
    console.log(chalk.yellow('[2/4] Getting an approved campaign...'));
    const campaignsRes = await axios.get(`${API_URL}/donor/campaigns`);
    
    if (campaignsRes.data.length === 0) {
      console.log(chalk.red('✗ No campaigns found'));
      console.log(chalk.yellow('Please create and approve a campaign first\n'));
      process.exit(1);
    }

    const campaign = campaignsRes.data[0];
    const campaignId = campaign._id;
    const initialAmount = campaign.currentAmount || 0;

    console.log(chalk.green(`✓ Campaign found: ${campaignId}`));
    console.log(chalk.green(`  Title: ${campaign.title}`));
    console.log(chalk.green(`  Initial amount: $${initialAmount}\n`));

    // Step 3: Send concurrent donations
    console.log(chalk.yellow('[3/4] Sending 5 concurrent donations of $50 each...'));
    
    const donationPromises = Array(5).fill(null).map((_, index) =>
      axios.post(`${API_URL}/donor/donations`, {
        driveId: campaignId,
        type: 'Cash',
        cashAmount: 50,
        donor: {
          name: `Concurrent Test Donor ${index + 1}`,
          email: `testdonor${index + 1}@concurrent-test.com`,
          contactNumber: '09123456789',
          address: 'Test Address',
        },
      }).then(() => {
        console.log(chalk.green(`  ✓ Donation ${index + 1} submitted`));
        return true;
      }).catch((err) => {
        console.log(chalk.red(`  ✗ Donation ${index + 1} failed: ${err.response?.data?.message || err.message}`));
        return false;
      })
    );

    const results = await Promise.all(donationPromises);
    const successCount = results.filter(r => r).length;
    console.log(chalk.green(`✓ ${successCount}/5 donations submitted\n`));

    // Step 4: Verify results
    console.log(chalk.yellow('[4/4] Waiting 2 seconds for database to update...'));
    await new Promise(resolve => setTimeout(resolve, 2000));

    const updatedRes = await axios.get(`${API_URL}/donor/campaigns`);
    const updatedCampaign = updatedRes.data.find(c => c._id === campaignId);
    const finalAmount = updatedCampaign.currentAmount || 0;

    const expectedAmount = initialAmount + (successCount * 50);

    console.log('\n' + chalk.blue('═══════════════════════════════════════════════════════════'));
    console.log(chalk.blue('RESULTS:'));
    console.log(`Initial Amount:  $${initialAmount}`);
    console.log(`Expected Final:  $${expectedAmount} (Initial + ${successCount}×$50)`);
    console.log(`Actual Final:    $${finalAmount}`);

    if (finalAmount === expectedAmount) {
      console.log('\n' + chalk.green('✅ SUCCESS! Concurrency control is working correctly!'));
      console.log(chalk.green('   No lost updates detected.\n'));
      console.log(chalk.blue('═══════════════════════════════════════════════════════════\n'));
      process.exit(0);
    } else {
      const diff = expectedAmount - finalAmount;
      console.log('\n' + chalk.red('❌ FAILURE! Amount mismatch detected!'));
      console.log(chalk.red(`   Difference: $${diff} (Lost update!)\n`));
      console.log(chalk.blue('═══════════════════════════════════════════════════════════\n'));
      process.exit(1);
    }
  } catch (error) {
    console.log(chalk.red(`\n❌ Error: ${error.message}\n`));
    process.exit(1);
  }
}

runTest();
