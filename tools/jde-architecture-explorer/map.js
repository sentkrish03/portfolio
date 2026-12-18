// Node positions and connections for the interactive map.
// Positions are on a 1000 x 650 canvas. Connections are my own reading of the System Overview Guide.

export const KINDS = [
  ['web', 'Browser and web'],
  ['logic', 'Logic (JDENET)'],
  ['data', 'Database access'],
  ['security', 'Security'],
  ['integration', 'Integration'],
  ['admin', 'Admin and runtime'],
];

// id, short label, x, y, component id in components.js (null = not a guide component)
export const NODES = [
  ['webclient', 'Web Client', 200, 50, 'webclient'],
  ['devclient', 'Development Client', 500, 50, 'devclient'],
  ['ext', 'External systems', 800, 50, null],

  ['portal', 'Portal', 100, 170, 'portal'],
  ['html', 'HTML Server', 300, 170, 'html'],
  ['ais', 'AIS Server', 500, 170, 'ais'],
  ['bss', 'Business Services', 700, 170, 'bss'],
  ['txn', 'Transaction Server', 900, 170, 'txn'],

  ['sso', 'Single Sign-on', 100, 290, 'sso'],
  ['security', 'Security Server', 300, 290, 'security'],
  ['ldap', 'LDAP', 500, 290, 'ldap'],
  ['ses', 'Secure Search', 700, 290, 'ses'],
  ['ovr', 'One View Reporting', 900, 290, 'ovr'],

  ['connectors', 'Connectors', 100, 410, 'connectors'],
  ['batchif', 'Batch interfaces', 300, 410, 'batchif'],
  ['enterprise', 'Enterprise Server', 500, 410, 'enterprise'],
  ['ube', 'Universal Batch Engine', 700, 410, 'ube'],
  ['bip', 'BI Publisher', 900, 410, 'bip'],

  ['deployment', 'Deployment Server', 100, 530, 'deployment'],
  ['servermanager', 'Server Manager', 300, 530, 'servermanager'],
  ['database', 'Database Server', 500, 530, 'database'],
  ['ams', 'Application Mgmt Suite', 700, 530, 'ams'],
  ['java', 'Java platform', 900, 530, 'java'],
];

// from, to, kind, short label, explanation
export const EDGES = [
  ['webclient', 'html', 'web', 'HTTPS', 'The browser gets HTML and JavaScript from the HTML Server and posts every user action back to it.'],
  ['devclient', 'enterprise', 'logic', 'JDENET', 'Development tools reach the Enterprise Server over JDENET.'],
  ['devclient', 'database', 'data', 'SQL', 'Reads and writes central objects and its own local database of objects under development.'],
  ['devclient', 'deployment', 'admin', 'Packages', 'Development clients are installed and updated from packages the Deployment Server distributes.'],
  ['webclient', 'sso', 'security', 'Redirect', 'With single sign-on, the browser is sent to the sign-on product first.'],
  ['html', 'enterprise', 'logic', 'JDENET', 'Business logic and batch requests go to kernels on the Enterprise Server.'],
  ['html', 'database', 'data', 'SQL', 'The HTML Server reads and writes application data through the database drivers.'],
  ['html', 'security', 'security', 'Sign-in', 'The HTML Server is the go-between that authenticates web users with the security server.'],
  ['security', 'enterprise', 'logic', 'Runs on', 'The security server is a dedicated process on the Enterprise Server.'],
  ['ldap', 'security', 'security', 'Profiles', 'When LDAP is enabled, the security kernel checks the directory for user profiles and roles.'],
  ['sso', 'html', 'security', 'Sign-on', 'A single sign-on product sits in front of the HTML Server and replaces its sign-on page.'],
  ['portal', 'html', 'web', 'WSRP', 'The portal consumes portlets from the HTML Server, which acts as the WSRP producer.'],
  ['ovr', 'html', 'web', 'Forms', 'One View reports are built and run from inside interactive applications served by the HTML Server.'],
  ['ovr', 'bip', 'integration', 'Layouts', 'BI Publisher layouts control how One View output is formatted.'],
  ['bip', 'ube', 'integration', 'XML', 'The batch engine writes XML. BI Publisher formats it with templates for print and electronic output.'],
  ['enterprise', 'ube', 'logic', 'Runs', 'Reports and batch processes run on the Enterprise Server.'],
  ['ube', 'database', 'data', 'SQL', 'Reports select the transactional data they report on, and batch processes change it.'],
  ['enterprise', 'database', 'data', 'SQL', 'Business functions and kernels read and write the database.'],
  ['enterprise', 'ses', 'integration', 'Index and query', 'The text search kernel feeds records to Secure Search as XML and sends it queries.'],
  ['ais', 'html', 'integration', 'AIS config', 'The AIS Server needs an AIS configuration with the HTML Server and reaches EnterpriseOne through it.'],
  ['ext', 'ais', 'integration', 'JSON / REST', 'Mobile apps, Java API clients and devices call AIS with JSON over REST.'],
  ['ext', 'bss', 'integration', 'Web services', 'Third-party systems call or receive web services, or exchange XML over HTTP(S).'],
  ['bss', 'enterprise', 'logic', 'Business logic', 'Published business services expose EnterpriseOne business logic.'],
  ['enterprise', 'txn', 'integration', 'Events', 'A business function creates an event and a JDENET message tells the Transaction Server to pick it up.'],
  ['txn', 'ext', 'integration', 'Notify', 'Subscribers receive events through their chosen transport type.'],
  ['ext', 'connectors', 'integration', 'Java / COM', 'Java and COM applications call business functions through connectors.'],
  ['connectors', 'enterprise', 'logic', 'Business functions', 'Connectors run on the Enterprise Server and expose business functions.'],
  ['batchif', 'enterprise', 'logic', 'Batch', 'Bulk loads and extracts run as batch processes on the Enterprise Server.'],
  ['batchif', 'database', 'data', 'Interface tables', 'Interface tables and table conversions move bulk data in and out of the database.'],
  ['deployment', 'enterprise', 'admin', 'Deploy', 'Software and updates are distributed to the Enterprise Server.'],
  ['servermanager', 'enterprise', 'admin', 'Agent', 'A Server Manager agent on the server passes commands and returns status.'],
  ['servermanager', 'html', 'admin', 'Agent', 'Deploys, configures, starts and stops the HTML Server.'],
  ['servermanager', 'ais', 'admin', 'Agent', 'Manages the AIS Server the same way.'],
  ['servermanager', 'bss', 'admin', 'Agent', 'Deploys business services artifacts to the Business Services Server.'],
  ['servermanager', 'txn', 'admin', 'Agent', 'Manages the Transaction Server.'],
  ['ams', 'servermanager', 'admin', 'Extends', 'Enterprise Manager builds on what Server Manager already monitors and sends commands through it.'],
  ['java', 'html', 'admin', 'Runtime', 'The HTML Server deploys into a Java runtime managed by an application server.'],
  ['java', 'ais', 'admin', 'Runtime', 'The AIS Server runs in the same kind of Java runtime.'],
  ['java', 'bss', 'admin', 'Runtime', 'Business services are written in Java and run in a Java runtime.'],
  ['java', 'txn', 'admin', 'Runtime', 'The Transaction Server runs in a Java runtime.'],
  ['java', 'servermanager', 'admin', 'Runtime', 'The Server Manager console runs in a Java application server and talks to agents through JMX.'],
];

// Walk-throughs. Each step is [from, to, what happens]. Highlights ignore direction.
export const SCENARIOS = [
  { id: 'signin', title: 'A user signs in', steps: [
    ['webclient', 'html', 'The browser asks the HTML Server for the sign-on page and sends the user ID and password.'],
    ['html', 'security', 'The HTML Server passes the credentials to the security server.'],
    ['security', 'enterprise', 'The security kernel on the Enterprise Server checks them against the security table.'],
    ['html', 'webclient', 'A valid session is opened and the user lands on the menu.'],
  ] },
  { id: 'sso', title: 'Sign-in with SSO and LDAP', steps: [
    ['webclient', 'sso', 'The browser is redirected to the single sign-on product instead of the native sign-on page.'],
    ['sso', 'html', 'After authentication the HTML Server trusts the single sign-on token.'],
    ['html', 'security', 'The HTML Server still asks the security server for the EnterpriseOne profile.'],
    ['ldap', 'security', 'If LDAP is enabled, the security kernel checks the directory for profile and role details.'],
  ] },
  { id: 'report', title: 'Run a report', steps: [
    ['webclient', 'html', 'The user submits a report from an interactive application.'],
    ['html', 'enterprise', 'The HTML Server sends the request to the Enterprise Server.'],
    ['enterprise', 'ube', 'The Universal Batch Engine runs the report.'],
    ['ube', 'database', 'The report selects its data from the database.'],
    ['bip', 'ube', 'If the report uses BI Publisher, the XML output is formatted with a template and stored, printed or emailed.'],
  ] },
  { id: 'rest', title: 'A mobile app calls AIS', steps: [
    ['ext', 'ais', 'The app sends a JSON request over REST to the AIS Server.'],
    ['ais', 'html', 'AIS uses its configuration with the HTML Server to work with an application form.'],
    ['html', 'enterprise', 'Business logic runs on the Enterprise Server.'],
    ['enterprise', 'database', 'Data is read or written in the database and the result returns the same way.'],
  ] },
  { id: 'bsfn', title: 'Call BSFN (XML Connector)', steps: [
    ['ext', 'connectors', 'A Java or COM application sends an XML request naming the business function and its input values.'],
    ['connectors', 'enterprise', 'The connector, which runs on the Enterprise Server, hands the call to the logic kernel that runs the business function.'],
    ['enterprise', 'database', 'The business function validates the data and reads or writes the database as needed.'],
    ['connectors', 'ext', 'The connector returns the result as XML to the calling application.'],
  ] },
  { id: 'event', title: 'Send an event (real-time)', steps: [
    ['enterprise', 'txn', 'A business function creates a real time event and a JDENET message tells the Transaction Server.'],
    ['txn', 'ext', 'The Transaction Server converts the event to XML and delivers it to every subscriber for that transport type.'],
  ] },
  { id: 'deploy', title: 'Rollout a change (Deploy a change)', steps: [
    ['devclient', 'database', 'A developer builds and checks in the change from the Development Client.'],
    ['devclient', 'deployment', 'A package is built and made available through the Deployment Server.'],
    ['deployment', 'enterprise', 'The update is distributed to the Enterprise Server.'],
    ['servermanager', 'html', 'Server Manager deploys the update to web servers and records the change in its audit history.'],
  ] },
  { id: 'search', title: 'Search records', steps: [
    ['webclient', 'html', 'The user types a search in an application.'],
    ['html', 'enterprise', 'The HTML Server hands the query to the text search kernel.'],
    ['enterprise', 'ses', 'The kernel sends the query and source group name to Secure Search, which returns the matches.'],
    ['html', 'webclient', 'The result is shown in the application.'],
  ] },
];
