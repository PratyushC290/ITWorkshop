const axios = require('axios');
const API = 'http://127.0.0.1:5001/api';
const axiosInst = axios.create({ baseURL: API, validateStatus: () => true });

async function runTest() {
  console.log('--- STARTING FLOW ---');

  const tryReg = async (email, pass, role) => {
    let res = await axiosInst.post('/auth/register', { name: `Test ${role}`, email, password: pass, role });
    if (res.status !== 201 && res.status !== 400) throw new Error(`Reg fail: ${JSON.stringify(res.data)}`);
    return (await axiosInst.post('/auth/login', { email, password: pass })).data.data.accessToken;
  };
  
  const custToken = await tryReg('cust5@test.com', 'password123', 'customer');
  const ownToken = await tryReg('own5@test.com', 'password123', 'restaurant');
  const ridToken = await tryReg('rid5@test.com', 'password123', 'rider');
  const adminToken = (await axiosInst.post('/auth/login', { email: 'admin@zomato-clone.com', password: 'admin123' })).data.data.accessToken;
  console.log('Tokens acquired');

  let createResRes = await axiosInst.post('/restaurants', {
    name: 'Rest 5', description: 'desc', cuisine: ['Indian'], phone: '123',
    address: { street: 'Main', city: 'City', state: 'State', zipCode: '10001' },
    location: { type: 'Point', coordinates: [72.8, 19.0] }
  }, { headers: { Authorization: `Bearer ${ownToken}` }});
  
  const myRestRes = await axiosInst.get('/restaurants/me/profile', { headers: { Authorization: `Bearer ${ownToken}` }});
  if (!myRestRes.data?.data) throw new Error(`Rest fetch failed: ${JSON.stringify(myRestRes.data)}`);
  const restId = myRestRes.data.data._id;
  await axiosInst.put(`/admin/restaurants/${restId}/verify`, { status: 'approved' }, { headers: { Authorization: `Bearer ${adminToken}` }});
  console.log('Rest setup active');

  const itemRes = await axiosInst.post('/restaurants/me/menu', {
    name: 'Fries', price: 100, category: 'Snacks', isVeg: true, isAvailable: true
  }, { headers: { Authorization: `Bearer ${ownToken}` }});
  if(!itemRes.data.data) throw new Error(`Item create failed: ${JSON.stringify(itemRes.data)}`);
  const itemId = itemRes.data.data._id;
  console.log('Menu active');

  await axiosInst.post('/riders/profile', {
    vehicleType: 'bicycle', vehicleNumber: 'MH01AB1111', drivingLicense: 'DL123456', isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [72.81, 19.01] }
  }, { headers: { Authorization: `Bearer ${ridToken}` }});
  
  const myRidRes = await axiosInst.get('/riders/profile', { headers: { Authorization: `Bearer ${ridToken}` }});
  const riderProfileId = myRidRes.data.data._id;
  await axiosInst.put(`/admin/riders/${riderProfileId}/verify`, { status: 'approved' }, { headers: { Authorization: `Bearer ${adminToken}` }});
  console.log('Rider active');

  const orderRes = await axiosInst.post('/orders', {
    restaurantId: restId,
    items: [{ menuItem: itemId, quantity: 1 }],
    deliveryAddress: {
      street: 'C',
      city: 'C',
      state: 'C',
      zipCode: '1',
      coordinates: { type: 'Point', coordinates: [72.82, 19.02] },
    },
    paymentMethod: 'cod', specialInstructions: ''
  }, { headers: { Authorization: `Bearer ${custToken}` }});
  if (orderRes.status !== 201) throw new Error(`Order place fail: ${JSON.stringify(orderRes.data)}`);
  const orderId = orderRes.data.data._id;
  console.log('Order active:', orderId);

  await axiosInst.patch(`/orders/${orderId}/status`, { status: 'confirmed' }, { headers: { Authorization: `Bearer ${ownToken}` }});
  await axiosInst.patch(`/orders/${orderId}/status`, { status: 'preparing' }, { headers: { Authorization: `Bearer ${ownToken}` }});
  
  console.log('Waiting for rider dispatch on preparing status...');
  await new Promise(r => setTimeout(r, 2000));
  
  const activeDelRes = await axiosInst.get('/riders/active-delivery', { headers: { Authorization: `Bearer ${ridToken}` }});
  if(!activeDelRes.data?.data) {
     console.log('!!!! RIDER NOT ASSIGNED !!!!', activeDelRes.data);
  } else {
     console.log('Rider assigned!', activeDelRes.data.data._id);
  }
}
runTest().catch(console.dir);
