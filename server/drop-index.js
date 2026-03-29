const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/.env' });

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/watertreat').then(async () => {
    try {
        await mongoose.connection.collection('carts').dropIndex('customer_1');
        console.log('Legacy index customer_1 dropped successfully.');
    } catch(e) {
        console.log('Error dropping index or index already dropped: ', e.message);
    }
    process.exit(0);
});
