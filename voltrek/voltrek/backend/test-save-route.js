const http = require('http');

const testData = {
  name: "Test Route Mumbai to Delhi",
  origin: {
    name: "Mumbai",
    lat: 19.076,
    lng: 72.877
  },
  destination: {
    name: "Delhi",
    lat: 28.704,
    lng: 77.102
  },
  stops: [],
  totalDistance: "1,400 km",
  totalTime: "24 hours",
  vehicleRange: 300,
  currentCharge: 80
};

const postData = JSON.stringify(testData);

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/routes/save',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer test123',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('Status Code:', res.statusCode);
    console.log('Response:', data);
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(postData);
req.end();