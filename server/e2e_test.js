const axios = require('axios');
const API = 'http://localhost:5001/api';
const axiosInst = axios.create({ baseURL: API, validateStatus: () => true });

async function runTest() {
  console.log('--- STARTING COMPREHENSIVE E2E TEST ---');

  // Register users
  const tryReg = async (email, pass, role) => {
    let res = await axiosInst.post('/auth/register', { name: `Test ${role}`, email, password: pass, role });
    if (res.status !== 201 && res.status !== 400) throw new Error(`Reg failed: ${JSON.stringify(res.data)}`);
    return (await axiosInst.post('/auth/login', { email, password: pass })).data.data.accessToken;
  };
  
  const custToken = await tryReg('cust3@test.com', 'password123', 'customer');
  const ownToken = await tryReg('own3@test.com', 'password123', 'restaurant');
  const ridToken = await tryReg('rid3@test.com', 'password123', 'rider');
  const adminToken = (await axiosInst.post('/auth/login', { email: 'admin@zomato-clone.com', password: 'admin123' })).data.data.accessToken;

  console.log('1. Authentication successful');

  // Owner creates Restaurant
  let createResRes = await axiosInst.post('/restaurants', {
    name: 'Test Rest 3', description: 'desc', cuisine: ['Indian'], phone: '123',
    address: { street: 'Main', city: 'City', state: 'State', zipCode: '10001' },
    location: { type: 'Point', coordinates: [72.8, 19.0] }
  }, { headers: { Authorization: `Bearer ${ownToken}` }});
  
  const myRestRes = await axiosInst.get('/restaurants/me/profile', { headers: { Authorization: `Bearer ${ownToken}` }});
  if (!myRestRes.data.data) throw new Error(`No Rest profile: ${JSON.stringify(myRestRes.data)}`);
  const restId = myRestRes.data.data._id;
  
  // Admin approves Restaurant
  await axiosInst.put(`/admin/restaurants/${restId}/verify`, { status: 'approved' }, { headers: { Authorization: `Bearer ${adminToken}` }});
  console.log('2. Restaurant created and verified');

  // Owner adds menu item
  const itemRes = await axiosInst.post('/restaurants/me/menu', {
    name: 'Pancakes', price: 150, category: 'Dessert', isVeg: true, isAvailable: true
  }, { headers: { Authorization: `Bearer ${ownToken}` }});
  if(!itemRes.data.data) throw new Error(`Menu item creation failed: ${JSON.stringify(itemRes.data)}`);
  const itemId = itemRes.data.data._id;
  console.log('3. Menu item added:', itemId);

  // Rider sets profile
  const ridProfRes = await axiosInst.post('/riders/profile', {
    vehicleType: 'bicycle', vehicleNumber: 'MH01AB1111', drivingLicense: 'DL123456', isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [72.81, 19.01] }
  }, { headers: { Authorization: `Bearer ${ridToken}` }});
  
  const myRidRes = await axiosInst.get('/riders/profile', { headers: { Authorization: `Bearer ${ridToken}` }});
  if (!myRidRes.data.data) throw new Error(`No Rider profile: ${JSON.stringify(myRidRes.data)}`);
  const riderProfileId = myRidRes.data.data._id;
  
  // Admin approves rider
  await axiosInst.put(`/admin/riders/${riderProfileId}/verify`, { status: 'approved' }, { headers: { Authorization: `Bearer ${adminToken}` }});
  console.log('4. Rider created and verified');

  // Customer creates order
  const orderRes = await axiosInst.post('/orders', {
    restaurantId: restId,
    items: [{ menuItem: itemId, quantity: 2 }],
    deliveryAddress: { street: 'C', city: 'C', state: 'C', zipCode: '1', coordinates: { type: 'Point', coordinates: [72.82, 19.02] } },
    paymentMethod: 'cod', specialInstructions: ''
  }, { headers: { Authorization: `Bearer ${custToken}` }});
  
  if (orderRes.status !== 201) throw new Error(`Order placement failed: ${JSON.stringify(orderRes.data)}`);
  const orderId = orderRes.data.data._id;
  console.log('5. Customer placed order:', orderId);

  // Owner updates status
  let os = await axiosInst.patch(`/orders/${orderId}/status`, { status: 'confirmed' }, { headers: { Authorization: `Bearer ${ownToken}` }});
  if (os.status !== 200) throw new Error(`Rest confirm fail: ${JSON.stringify(os.data)}`);
  os = await axiosInst.patch(`/orders/${orderId}/status`, { status: 'preparing' }, { headers: { Authorization: `Bearer ${ownToken}` }});
  if (os.status !== 200) throw new Error(`Rest prepare fail: ${JSON.stringify(os.data)}`);
  
  console.log('6. Restaurant accepted and preparing order. Waiting for rider dispatch...');
  await new Promise(r => setTimeout(r, 3000));
  
  os = await axiosInst.patch(`/orders/${orderId}/status`, { status: 'ready' }, { headers: { Authorization: `Bearer ${ownToken}` }});
  if (os.status !== 200) throw new Error(`Rest ready fail: ${JSON.stringify(os.data)}`);

  console.log('7. Restaurant marked order ready. Waiting 2s...');
  await new Promise(r => setTimeout(r, 2000));

  // Rider completes
  const activeDelRes = await axiosInst.get('/riders/active-delivery', { headers: { Authorization: `Bearer ${ridToken}` }});
  console.log('8. Rider active delivery fetched:', activeDelRes.data);

  if(!activeDelRes.data.data) {
     console.log('!!!! RIDER NOT ASSIGNED !!!!');
  }

  // Rider updates status
  const ridAcc = await axiosInst.post(`/riders/accept/${orderId}`, {}, { headers: { Authorization: `Bearer ${ridToken}` }});
  console.log('Rider Accept:', ridAcc.data);

  const testOrder = await axiosInst.get(`/orders/${orderId}`, { headers: { Authorization: `Bearer ${custToken}` }});
  console.log('FINAL ORDER STATUS:', testOrder.data.data.status);
  
}
runTest().catch(e => console.error('E2E ERROR:', e.message));
