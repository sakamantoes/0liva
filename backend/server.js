const app = require('./src/app');
const config = require('./src/config/database');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`JSON database initialized at: ${config.dbPath}`);
});