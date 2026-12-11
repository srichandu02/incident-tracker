const express = require('express');
const cors = require('cors');
const incidentRoutes = require('./routes/incidentRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

app.use('/api/incidents', incidentRoutes);

app.use(notFound);
app.use(errorHandler); // must be registered last

module.exports = app;
