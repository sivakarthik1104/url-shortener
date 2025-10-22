// Create the database and collections
db = db.getSiblingDB('urlshortener');

// Create a user with read/write access to the database
db.createUser({
  user: process.env.MONGO_USER || 'urlshortener',
  pwd: process.env.MONGO_PASSWORD || 'urlshortener123',
  roles: [
    { role: 'readWrite', db: 'urlshortener' },
    { role: 'dbAdmin', db: 'urlshortener' }
  ]
});

// Create indexes for better performance
db.urls.createIndex({ shortId: 1 }, { unique: true });
db.urls.createIndex({ userId: 1 });
db.clicks.createIndex({ urlId: 1 });
db.clicks.createIndex({ timestamp: -1 });

print('MongoDB initialization complete');
