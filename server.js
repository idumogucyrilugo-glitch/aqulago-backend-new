const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());

app.get('/', (req, res) => res.send('AquilaGo Backend Live ✅'));

app.get('/api/offers', async (req, res) => {
  const { from = 'VIE', to = 'LHR', departure_date } = req.query;
  const date = departure_date || new Date().toISOString().split('T')[0]; // Use today if no date

  // Validate required params
  if (!from || !to) {
    return res.status(400).json({ error: 'Missing from or to' });
  }

  try {
    const response = await axios.post('https://api.duffel.com/air/offer_requests', {
      data: {
        slices: [{ origin: from, destination: to, departure_date: date }],
        passengers: [{ type: "adult" }],
        cabin_class: "economy"
      }
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.DUFFEL_API_KEY}`,
        'Duffel-Version': 'v1',
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    const offers = response.data.data.offers || [];
    const simplified = offers.slice(0, 12).map(o => ({
      airline: o.owner.name || 'Unknown Airline',
      price: Math.round(parseFloat(o.total_amount) || 0),
      depart: new Date(o.slices[0].segments[0].departing_at).toLocaleDateString(),
      offerId: o.id,
      stops: o.slices[0].segments.length - 1
    }));

    res.json(simplified);
  } catch (err) {
    console.error('Duffel Error:', err.response?.data || err.message);
    // Return empty array on error (no crash)
    res.status(200).json([]); // Changed to 200 to avoid frontend 500 handling
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
