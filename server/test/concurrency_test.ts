import 'dotenv/config';
import axios from 'axios';
import prisma from '../src/shared/prisma';

const API_URL = 'http://127.0.0.1:5000/api/v1';

interface ITestResult {
  index: number;
  success: boolean;
  status: number;
  data?: any;
  message?: string;
}

async function runConcurrencyTest() {
  console.log('🚀 === STARTING CONCURRENCY RACE CONDITION TEST === 🚀');

  // 1. Create 10 test customers
  console.log('1️⃣ Creating/logging in 10 test customers...');
  const customerTokens: string[] = [];

  for (let i = 1; i <= 10; i++) {
    const email = `test_customer_${i}@test.com`;
    try {
      const regRes = await axios.post(`${API_URL}/auth/register`, {
        email,
        password: 'password123',
        fullName: `Test User ${i}`,
      });
      customerTokens.push(regRes.data.data.accessToken);
    } catch {
      // Already registered, just login
      const loginRes = await axios.post(`${API_URL}/auth/login`, {
        email,
        password: 'password123',
      });
      customerTokens.push(loginRes.data.data.accessToken);
    }
  }
  console.log(`✅ ${customerTokens.length} test customer tokens ready.`);

  // 2. Find or create a specific slot with CAPACITY = 1
  const acService = await prisma.service.findFirst({
    where: { slug: 'ac-deep-cleaning-servicing' },
  });

  if (!acService) {
    throw new Error('AC Service not found in DB!');
  }

  // Create a brand new slot with capacity = 1
  const testSlot = await prisma.slot.create({
    data: {
      serviceId: acService.id,
      date: new Date(new Date().setDate(new Date().getDate() + 5)),
      startTime: '11:00 AM',
      endTime: '12:00 PM',
      capacity: 1,
      bookedCount: 0,
      isActive: true,
    },
  });

  console.log(`2️⃣ Created Test Slot with ID: ${testSlot.id} (Capacity: ${testSlot.capacity}, BookedCount: ${testSlot.bookedCount})`);

  // 3. Launch 10 simultaneous booking requests at the EXACT SAME MILLISECOND
  console.log('3️⃣ Firing 10 concurrent requests for the single-capacity slot in parallel...');

  const bookingPromises: Promise<ITestResult>[] = customerTokens.map((token, index) => {
    return axios
      .post(
        `${API_URL}/bookings`,
        {
          serviceId: acService.id,
          slotId: testSlot.id,
          bookingType: 'ONE_TIME',
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      .then((res) => {
        return { index: index + 1, success: true, status: res.status, data: res.data };
      })
      .catch((err) => {
        return {
          index: index + 1,
          success: false,
          status: err.response?.status || 500,
          message: err.response?.data?.message || err.message,
        };
      });
  });

  const results = await Promise.all(bookingPromises);

  // 4. Analyze Results
  const successfulBookings = results.filter((r) => r.success);
  const failedBookings = results.filter((r) => !r.success);

  console.log('\n📊 === CONCURRENCY TEST RESULTS === 📊');
  console.log(`✅ Total Successful Bookings: ${successfulBookings.length}`);
  console.log(`❌ Total Rejected Requests: ${failedBookings.length}`);

  results.forEach((r) => {
    if (r.success) {
      console.log(`  [Customer ${r.index}] -> SUCCESS (Status ${r.status}, Booking Code: ${r.data?.data?.bookingCode})`);
    } else {
      console.log(`  [Customer ${r.index}] -> REJECTED (Status ${r.status}: "${r.message}")`);
    }
  });

  // 5. Verify Database Invariant
  const finalSlot = await prisma.slot.findUnique({
    where: { id: testSlot.id },
  });

  console.log('\n🔍 Database Invariant Check:');
  console.log(`  Slot Final Capacity: ${finalSlot?.capacity}`);
  console.log(`  Slot Final BookedCount: ${finalSlot?.bookedCount}`);

  if (successfulBookings.length === 1 && failedBookings.length === 9 && finalSlot?.bookedCount === 1) {
    console.log('\n🏆 CONCURRENCY TEST PASSED PERFECTLY! ZERO RACE CONDITIONS / OVERBOOKING DETECTED! 🎉\n');
  } else {
    console.error('\n❌ CONCURRENCY TEST FAILED! Invariant violated.\n');
    process.exit(1);
  }
}

runConcurrencyTest()
  .catch((e) => {
    console.error('Fatal Test Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
