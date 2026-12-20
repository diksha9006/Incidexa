
const Service = require('./models/Service');
const Incident = require('./models/Incident');
const Postmortem = require('./models/Postmortem');

const hoursAgo = (hours, now) =>
  new Date(now.getTime() - hours * 60 * 60 * 1000);

// Clearly identified fictional demonstration services.
const SERVICE_DATA = [
  {
    name: 'Payments API',
    description: 'Handles card, UPI and online payments',
    owner: 'Aarav',
    healthStatus: 'Degraded',
  },
  {
    name: 'Auth Service',
    description: 'Authentication, authorization and sessions',
    owner: 'Meera',
    healthStatus: 'Operational',
  },
  {
    name: 'Orders Database',
    description: 'Primary MongoDB database for orders',
    owner: 'Rohan',
    healthStatus: 'Operational',
  },
  {
    name: 'Notification Service',
    description: 'Email, SMS and push notifications',
    owner: 'Sana',
    healthStatus: 'Outage',
  },
  {
    name: 'Web Frontend',
    description: 'Customer-facing React application',
    owner: 'Diksha',
    healthStatus: 'Operational',
  },
  {
    name: 'API Gateway',
    description: 'API routing and traffic management',
    owner: 'Arjun',
    healthStatus: 'Degraded',
  },
  {
    name: 'Inventory Service',
    description: 'Product inventory and stock management',
    owner: 'Priya',
    healthStatus: 'Operational',
  },
  {
    name: 'Analytics Service',
    description: 'Business analytics and reporting',
    owner: 'Neha',
    healthStatus: 'Operational',
  },
];

// Title, severity, status, service index,
// hours ago, resolution minutes, root cause.
const INCIDENT_DATA = [
  ['Payment gateway timeouts', 'Critical', 'Investigating', 0, 2, 0, 'Connection pool exhaustion'],
  ['SMS provider unavailable', 'Critical', 'Open', 3, 4, 0, 'External provider returning HTTP 503'],
  ['API gateway latency spike', 'High', 'Investigating', 5, 7, 0, 'Unexpected traffic increase'],
  ['Delayed email delivery', 'High', 'Open', 3, 10, 0, 'Notification queue backlog'],
  ['Intermittent checkout failures', 'High', 'Open', 0, 14, 0, 'Upstream payment request failures'],
  ['Inventory synchronization delay', 'Medium', 'Investigating', 6, 20, 0, 'Delayed background processing'],
  ['Analytics report generation delay', 'Medium', 'Open', 7, 26, 0, 'Reporting queue saturation'],
  ['Mobile navigation issue', 'Low', 'Open', 4, 30, 0, 'Responsive layout regression'],
  ['Gateway rate limiting errors', 'Medium', 'Investigating', 5, 38, 0, 'Incorrect rate limit configuration'],

  ['Login failures after deployment', 'Critical', 'Resolved', 1, 18, 45, 'Expired JWT signing key'],
  ['Database connection outage', 'Critical', 'Resolved', 2, 30, 65, 'Database connection pool exhausted'],
  ['Payment processing failure', 'Critical', 'Resolved', 0, 42, 55, 'Payment provider configuration error'],
  ['Production API unavailable', 'Critical', 'Resolved', 5, 55, 80, 'Incorrect load balancer configuration'],
  ['Order creation failures', 'High', 'Resolved', 2, 65, 35, 'Database transaction conflicts'],
  ['Authentication token errors', 'High', 'Resolved', 1, 78, 40, 'Token refresh logic regression'],
  ['Inventory update failures', 'High', 'Resolved', 6, 90, 50, 'Concurrent inventory writes'],
  ['Notification queue stalled', 'High', 'Resolved', 3, 104, 60, 'Background worker stopped unexpectedly'],
  ['Frontend deployment failure', 'High', 'Resolved', 4, 120, 30, 'Missing build environment variable'],
  ['Slow order search queries', 'High', 'Resolved', 2, 140, 75, 'Missing database index'],
  ['Dashboard loading delay', 'Medium', 'Resolved', 7, 152, 25, 'Inefficient aggregation query'],
  ['Duplicate notification messages', 'Medium', 'Resolved', 3, 165, 35, 'Missing idempotency check'],
  ['Product search latency', 'Medium', 'Resolved', 6, 190, 45, 'Unoptimized search query'],
  ['Session expiration issue', 'Medium', 'Resolved', 1, 225, 30, 'Incorrect session timeout setting'],
  ['Analytics export timeout', 'Medium', 'Resolved', 7, 270, 55, 'Large synchronous export operation'],
  ['Incorrect order status display', 'Medium', 'Resolved', 4, 320, 20, 'Stale frontend cache'],
  ['API response format mismatch', 'Medium', 'Resolved', 5, 380, 25, 'Inconsistent response serialization'],
  ['Mobile checkout layout issue', 'Low', 'Resolved', 4, 450, 15, 'Missing responsive CSS breakpoint'],
  ['Incorrect report date formatting', 'Low', 'Resolved', 7, 520, 20, 'Timezone formatting mismatch'],
  ['Inventory tooltip not displaying', 'Low', 'Resolved', 6, 600, 10, 'Incorrect component state'],
  ['Notification badge display issue', 'Low', 'Resolved', 4, 690, 15, 'Frontend state synchronization issue'],
];

// Remove only records explicitly marked as demo.
const clearDemoData = async () => {
  const postmortems = await Postmortem.deleteMany({ isDemo: true });
  const incidents = await Incident.deleteMany({ isDemo: true });
  const services = await Service.deleteMany({ isDemo: true });

  return {
    services: services.deletedCount,
    incidents: incidents.deletedCount,
    postmortems: postmortems.deletedCount,
  };
};

const seedDatabase = async (now = new Date()) => {
  const names = SERVICE_DATA.map((service) => service.name);

  // Refuse to overwrite existing non-demo services.
  const clash = await Service.find({
    name: { $in: names },
    isDemo: { $ne: true },
  }).select('name').lean();

  if (clash.length > 0) {
    throw new Error(
      'Demo service name conflict: ' +
      clash.map((service) => service.name).join(', ') +
      '. No records were changed.'
    );
  }

  // Protect real records that reference existing demo records.
  const oldServices = await Service.find({ isDemo: true }).select('_id');
  const oldIncidents = await Incident.find({ isDemo: true }).select('_id');

  const linkedIncident = await Incident.exists({
    isDemo: { $ne: true },
    services: { $in: oldServices.map((service) => service._id) },
  });

  const linkedPostmortem = await Postmortem.exists({
    isDemo: { $ne: true },
    incident: { $in: oldIncidents.map((incident) => incident._id) },
  });

  if (linkedIncident || linkedPostmortem) {
    throw new Error(
      'Non-demo records reference existing demo data. Seeding cancelled.'
    );
  }

  await clearDemoData();

  const services = await Service.insertMany(
    SERVICE_DATA.map((service) => ({
      ...service,
      isDemo: true,
    }))
  );

  const incidentRecords = INCIDENT_DATA.map(
    ([title, severity, status, serviceIndex, age, minutes, cause]) => {
      const service = services[serviceIndex];
      const createdAt = hoursAgo(age, now);

      const resolvedAt = status === 'Resolved'
        ? new Date(createdAt.getTime() + minutes * 60000)
        : null;

      const timeline = [
        {
          message: 'Incident reported and recorded.',
          status: 'Open',
          createdAt,
        },
      ];

      if (status !== 'Open') {
        timeline.push({
          message: 'Engineering team investigating: ' + cause,
          status: 'Investigating',
          createdAt: new Date(createdAt.getTime() + 5 * 60000),
        });
      }

      if (resolvedAt) {
        timeline.push({
          message: 'Corrective fix applied and service recovery verified.',
          status: 'Resolved',
          createdAt: resolvedAt,
        });
      }

      return {
        title,
        description:
          'Demonstration incident affecting ' + service.name +
          '. Engineering team identified the following issue: ' +
          cause + '.',
        severity,
        status,
        services: [service._id],
        assignee: service.owner,
        rootCause: status === 'Resolved' ? cause : '',
        createdAt,
        updatedAt: resolvedAt || timeline[timeline.length - 1].createdAt,
        resolvedAt,
        timeline,
        isDemo: true,
      };
    }
  );

  const incidents = await Incident.insertMany(incidentRecords);

  // Create 15 postmortems for resolved incidents.
  const resolved = incidents
    .filter((incident) => incident.status === 'Resolved')
    .slice(0, 15);

  const postmortems = await Postmortem.insertMany(
    resolved.map((incident, index) => ({
      incident: incident._id,
      isDemo: true,
      status: index < 10
        ? 'Published'
        : index < 13
          ? 'In Review'
          : 'Draft',

      summary:
        'Demonstration postmortem for ' + incident.title +
        '. The engineering team investigated and restored normal operation.',

      impact:
        'Affected service requests experienced reduced availability or performance. ' +
        'This is a fictional demonstration record.',

      rootCause: incident.rootCause,

      contributingFactors:
        'Insufficient automated checks and monitoring coverage for this failure scenario.',

      whatWentWell:
        'The incident was documented, assigned and investigated using the incident timeline.',

      whatWentWrong:
        'The failure scenario was not detected before it affected the service.',

      lessonsLearned:
        'Improve automated testing and monitoring for: ' +
        incident.rootCause + '.',

      actionItems: [
        {
          description: 'Apply and verify the corrective fix',
          type: 'Corrective',
          owner: incident.assignee,
          done: true,
        },
        {
          description: 'Add regression tests for this failure scenario',
          type: 'Preventive',
          owner: incident.assignee,
          done: index % 2 === 0,
          dueDate: new Date(now.getTime() + 7 * 86400000),
        },
        {
          description: 'Update monitoring alerts and incident runbook',
          type: 'Preventive',
          owner: incident.assignee,
          done: false,
          dueDate: new Date(now.getTime() + 14 * 86400000),
        },
      ],
    }))
  );

  return {
    services: services.length,
    incidents: incidents.length,
    postmortems: postmortems.length,
  };
};

module.exports = { seedDatabase, clearDemoData };

// Command-line entry point.
if (require.main === module) {
  require('dotenv').config();

  const mongoose = require('mongoose');
  const connectDB = require('./config/db');

  const wantsClear = process.argv.includes('--clear');
  const confirmed = process.argv.includes('--yes');

  const run = async () => {
    try {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Demo seeding is disabled in production mode.');
      }

      const databaseName = new URL(process.env.MONGO_URI)
        .pathname.slice(1);

      if (databaseName !== 'incidexa_preview') {
        throw new Error(
          'Safety check: this script only permits incidexa_preview.'
        );
      }

      if (!wantsClear && !confirmed) {
        console.log('Run npm run seed -- --yes to add demo data.');
        return;
      }

      await connectDB(process.env.MONGO_URI);

      const counts = wantsClear
        ? await clearDemoData()
        : await seedDatabase();

      console.log(
        wantsClear ? 'Removed demo data:' : 'Added demo data:',
        counts
      );
    } catch (error) {
      console.error('Failed:', error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  };

  run();
}
