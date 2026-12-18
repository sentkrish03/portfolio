// Own-words reference data for the JDE Architecture Explorer. General knowledge of
// EnterpriseOne 9.x; names and versions vary by release and installation.

export const LAYERS = [
  { id: 'client', name: 'Client', tag: 'Users and callers',
    what: 'Whoever starts a request: a person in a browser, a mobile device, or another system calling a REST endpoint.',
    runs: ['Web browser', 'Mobile apps and tablets', 'External apps and scripts calling REST'],
    talksTo: 'Presentation layer for screens, Integration layer for service calls.',
    notes: ['Nothing JDE-specific is installed on the client for the web interface.', 'Third-party tools normally skip the screens and go straight to the integration layer.'] },
  { id: 'presentation', name: 'Presentation', tag: 'HTML / web server',
    what: 'A Java web server that draws each application as a web page and reacts to what the user does. It reads the stored form definition, builds the page, and sends user actions on to the logic.',
    runs: ['JAS (Java Application Server) on WebLogic, WebSphere or similar', 'Form and menu rendering', 'Session handling and security checks'],
    talksTo: 'Logic layer (through JDENET) and, for simple lookups, the database directly through JDBC.',
    notes: ['Scale it by adding web servers behind a load balancer.', 'It holds the screens, not the business rules.'] },
  { id: 'integration', name: 'Integration services', tag: 'AIS, Orchestrator, BSSV',
    what: 'The doorway for other systems. It exposes JDE forms, data and business functions as services so outside programs do not need a screen.',
    runs: ['AIS server: REST access to forms and data', 'Orchestrator: no-code flows built from steps and rules', 'Business Services (BSSV): SOAP web services', 'Real-time events and notifications'],
    talksTo: 'Logic layer (business functions and forms) and the database through the same rules a screen user would hit.',
    notes: ['It reuses the logic layer, so one set of business rules serves both screens and integrations.', 'Orchestrator builds on AIS, so it needs an AIS server.'] },
  { id: 'logic', name: 'Application logic', tag: 'Enterprise / logic server',
    what: 'Where the business rules run. Reusable business functions and batch programs execute here, close to the data, written in C or built with event rules.',
    runs: ['Business functions (C and named event rules)', 'Master business functions that wrap a whole transaction', 'UBEs (batch reports and processes)', 'JDENET: the message layer between servers', 'Scheduler and queue management'],
    talksTo: 'Data access layer for every read and write; answers requests from presentation and integration.',
    notes: ['Putting rules here keeps them in one place for every caller.', 'Object Configuration Manager (OCM) decides which machine runs each function.'] },
  { id: 'data', name: 'Data access', tag: 'JDEBASE / middleware',
    what: 'The translation layer. Code asks for data in a database-neutral way, and this layer turns that into the right SQL and driver calls for whichever database is in use.',
    runs: ['JDEBASE database middleware', 'ODBC or native client drivers', 'Data dictionary and table specifications', 'OCM mappings from logical datasource to real database'],
    talksTo: 'The relational database below it.',
    notes: ['This is why the same code runs on Oracle, SQL Server or DB2.', 'Wrong OCM mappings are a common cause of "works in one environment only".'] },
  { id: 'database', name: 'Database and platform', tag: 'Storage and servers',
    what: 'The bottom of the stack: the relational database that stores business data and the operating system and hardware under everything.',
    runs: ['Business data, control tables and system tables', 'Central objects (specifications) per release', 'Oracle, SQL Server or DB2 on Linux, Windows, AIX or IBM i', 'Physical or virtual servers, cloud or on premises'],
    talksTo: 'Receives SQL from the data access layer.',
    notes: ['Backups, tuning and capacity live here.', 'Cloud hosting changes where it runs, not how the layers relate.'] },
];

export const MVC = [
  { role: 'Model', jde: 'Business functions, master business functions and business views',
    does: 'Owns the data rules: validate, calculate, read and write. One call should do one complete, correct piece of work.' },
  { role: 'View', jde: 'Forms, grids and menus defined in Form Design, drawn by the web server',
    does: 'Shows data and collects input. It should not decide business outcomes by itself.' },
  { role: 'Controller', jde: 'Event rules, form events and form interconnects',
    does: 'Reacts to a user action, decides which model to call, passes the result back to the view and can open the next form.' },
];

export const FLOW = [
  { who: 'You', what: 'Click OK on a form.', layer: 'client' },
  { who: 'Web server', what: 'Receives the action and finds the event that belongs to that button.', layer: 'presentation' },
  { who: 'Controller', what: 'The event rule runs and calls the business function with the field values.', layer: 'presentation' },
  { who: 'Logic server', what: 'The business function validates the data and builds the database request.', layer: 'logic' },
  { who: 'Data access', what: 'The middleware turns that request into SQL for the configured database.', layer: 'data' },
  { who: 'Database', what: 'Runs the statement and returns the rows or a status.', layer: 'database' },
  { who: 'Web server', what: 'Receives the result, refreshes the grid and shows any messages.', layer: 'presentation' },
];

// Big picture: three horizontal bands plus two side columns.
export const BIG = [
  { band: 'Application suites', items: ['Financials', 'Manufacturing', 'Asset management', 'Supply management', 'Project management', 'CRM', 'Health and safety', 'HCM'],
    note: 'The business modules people use every day. They are built on Tools and never talk to the database or hardware directly.' },
  { band: 'EnterpriseOne Tools', items: ['One-click installation', 'Integrations and orchestrations', 'Extensibility frameworks', 'User experience and reporting', 'Development tools and lifecycle management'],
    note: 'The runtime and the development environment. It hides the database, operating system and web server behind one abstraction layer, so every application looks the same on any supported platform.' },
  { band: 'Platforms', items: ['EnterpriseOne servers (database, enterprise, web tier, clients)', 'Operating system', 'Virtualization and containers', 'Hardware', 'On premises or cloud'],
    note: 'What everything runs on. The same architecture applies whether this is your own data centre or a cloud.' },
];
export const SIDES = [
  ['Generic middleware', 'Connects EnterpriseOne with other platforms and standards.'],
  ['Other enterprise and third-party applications', 'Outside systems that exchange data with JDE through the integration layer.'],
];

// need: 'core' = almost every installation, 'optional' = add when you need the capability.
export const SERVERS = [
  { name: 'End-user browser and mobile clients', need: 'core', role: 'How people reach the system. No JDE software is installed on the device.', talks: 'HTML server, AIS server', scale: 'Not applicable' },
  { name: 'HTML server', need: 'core', role: 'Serves the web interface (JAS).', talks: 'Enterprise server, database, AIS', scale: 'Add nodes behind a load balancer' },
  { name: 'Enterprise server', need: 'core', role: 'Runs business functions, batch jobs and JDENET services.', talks: 'Database, HTML server, other logic servers', scale: 'Add logic servers and spread work with OCM' },
  { name: 'Database server', need: 'core', role: 'Stores business data, system tables and central objects.', talks: 'Enterprise server, HTML server, deployment server', scale: 'Bigger hardware, replicas, tuning' },
  { name: 'Deployment server', need: 'core', role: 'Holds the master copy of objects and builds and ships packages.', talks: 'Database, enterprise servers, development clients', scale: 'Usually one per installation' },
  { name: 'Server Manager', need: 'core', role: 'Installs, configures, monitors and updates the other servers from one console.', talks: 'Every managed server through agents', scale: 'One console, many agents' },
  { name: 'Development client', need: 'core', role: 'The workstation where developers build applications, reports and business functions.', talks: 'Deployment server, database', scale: 'One per developer' },
  { name: 'AIS server', need: 'optional', role: 'REST gateway for forms, data and Orchestrator flows. Required for Orchestrator and most mobile apps.', talks: 'Enterprise server, Orchestrator, external callers', scale: 'Add AIS instances behind a load balancer' },
  { name: 'Business Services server', need: 'optional', role: 'Hosts SOAP business services (BSSV) for system-to-system integration.', talks: 'Enterprise server, external systems', scale: 'Add instances as call volume grows' },
  { name: 'Transaction server', need: 'optional', role: 'Handles real-time events and messages between systems.', talks: 'Enterprise server, subscribers', scale: 'Add instances as event volume grows' },
  { name: 'Analytics server', need: 'optional', role: 'Supports analytics and dashboards on top of JDE data.', talks: 'Database, HTML server', scale: 'Sized by reporting load' },
  { name: 'Portal server', need: 'optional', role: 'Puts JDE content into an enterprise portal alongside other applications.', talks: 'HTML server, identity management', scale: 'Depends on the portal product' },
  { name: 'Identity management', need: 'optional', role: 'Central sign-in and single sign-on shared across applications.', talks: 'HTML server, portal, directory services', scale: 'Depends on the identity product' },
];
