export const engineer = {
  name: 'Tariq Mehmood', trade: 'Plumber', rating: 4.8,
  totalJobs: 143, yearsExp: 6, verified: true,
  distance: '1.2 km', eta: '8 min',
  bio: 'Certified plumber with 6 years of experience across Islamabad and Rawalpindi.',
};

export const job = {
  id: 'EC-2847', service: 'Plumbing',
  title: 'Kitchen sink pipe joint leak',
  status: 'en_route', quotedAmount: 2200, platformFee: 330,
  address: 'House 14, Street 5, G-10/2, Islamabad',
  customer: 'Ahmed Raza', scheduledAt: 'Today, 3:30 PM',
};

export const reviews = [
  { name: 'Bilal Ahmed',  rating: 5, comment: 'Excellent work, very professional.', date: '3 days ago' },
  { name: 'Sara Khan',    rating: 5, comment: 'Fixed the issue on first visit.', date: '1 week ago' },
  { name: 'Usman Ali',   rating: 4, comment: 'Good service, arrived on time.', date: '2 weeks ago' },
];

export const triageMessages = [
  { role: 'ai', text: 'Where exactly is the leak — under the sink or from the tap itself?' },
  { role: 'user', text: 'Under the sink, from the pipe joints.' },
  { role: 'ai', text: 'Is the water dripping slowly or flowing continuously?' },
  { role: 'user', text: 'Dripping but getting worse.' },
  { role: 'ai', text: 'Got it. One last question — how old is the plumbing roughly?' },
  { role: 'user', text: 'Around 5 years.' },
];

export const triageBrief = {
  faultType: 'Pipe joint leak', location: 'Kitchen sink',
  severity: 'Moderate', estimatedDuration: '45 min',
  costRange: 'PKR 1,500 – 2,500',
};

export const trades = [
  { key: 'Plumber',     label: 'Plumbing',     icon: 'pipe-wrench' },
  { key: 'Electrician', label: 'Electrician',  icon: 'flash' },
  { key: 'AC',          label: 'AC & Cooling', icon: 'air-conditioner' },
  { key: 'Carpenter',   label: 'Carpenter',    icon: 'hammer-screwdriver' },
  { key: 'Painter',     label: 'Painter',      icon: 'format-paint' },
  { key: 'General',     label: 'General',      icon: 'tools' },
];

export const recentJobs = [
  { id: 'EC-2811', title: 'Ceiling fan installation', trade: 'Electrician', status: 'completed', amount: 1800, date: '12 May' },
  { id: 'EC-2790', title: 'AC gas refill & service',  trade: 'AC',          status: 'completed', amount: 4500, date: '5 May' },
  { id: 'EC-2768', title: 'Bedroom door hinge repair', trade: 'Carpenter',  status: 'completed', amount: 1200, date: '28 Apr' },
];

export const earningsTransactions = [
  { id: 'EC-2847', title: 'Kitchen sink pipe leak', earned: 1870, fee: 330, date: 'Today, 3:30 PM' },
  { id: 'EC-2839', title: 'Bathroom tap replacement', earned: 1530, fee: 270, date: 'Today, 11:00 AM' },
  { id: 'EC-2831', title: 'Water motor wiring fix',  earned: 2210, fee: 390, date: 'Yesterday' },
  { id: 'EC-2820', title: 'Drain unclogging',        earned: 1275, fee: 225, date: 'Yesterday' },
  { id: 'EC-2814', title: 'Geyser thermostat',       earned: 1955, fee: 345, date: '14 May' },
];

export const earnings = {
  today: 3400,
  week: 18200,
  month: 67500,
};

export const earningsChart = {
  Today:    { label: 'Today',      total: 3400,  bars: [400, 0, 900, 0, 1530, 0, 1870], axis: ['9', '11', '1', '3', '5', '7', '9'] },
  'This Week': { label: 'This Week', total: 18200, bars: [2400, 3100, 2800, 0, 3400, 4100, 2400], axis: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] },
  'This Month': { label: 'This Month', total: 67500, bars: [14200, 16800, 18300, 18200], axis: ['W1', 'W2', 'W3', 'W4'] },
};

export const customer = { name: 'Ahmed', fullName: 'Ahmed Raza' };
