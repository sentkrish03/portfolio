// Component-by-component reference for EnterpriseOne 9.2, written in my own words after
// reading Oracle's public "System Overview Guide" (9.2). Source: docs.oracle.com, 9.2 > Cross Product > System Overview Guide.
// Platform keys: lin, sol, win, hp, aix, ibmi.

export const OS = [['lin', 'Linux x86-64'], ['sol', 'Solaris SPARC'], ['win', 'Windows x86-64'], ['hp', 'HP-UX Itanium'], ['aix', 'AIX Power'], ['ibmi', 'IBM i Power']];
const ALL = ['lin', 'sol', 'win', 'hp', 'aix', 'ibmi'];

export const GROUP_ORDER = ['Base components', 'System administration and monitoring', 'Integration and interoperability', 'Reporting', 'Security', 'Portal and search', 'Clients', 'Java platform'];

export const INTRO = [
  'EnterpriseOne is a modular suite of business applications meant for fast deployment, easy administration and a low cost of ownership. It suits companies that make, build, distribute, service or manage products and physical assets.',
  'EnterpriseOne Tools is the runtime and the development environment underneath those applications. It connects to databases, web application servers, reporting products and third-party software, and it acts as an abstraction layer, so applications do not depend directly on the platform or middleware below them. Users see the same application whatever the hardware or database is.',
  'Everything drawn as a server in architecture diagrams is really a logical component. Several can share one machine, or run in separate virtual machines. The guide exists to help you plan a topology: what each component does, which are required, which are optional and which platforms each runs on.',
];

export const COMPONENTS = [
  // ---------------- Base components
  { id: 'enterprise', group: 'Base components', name: 'Enterprise Server', need: 'core', plat: ALL,
    summary: ['A critical hub of the architecture. It authenticates users through the security server, runs business logic (the logic server) and batch work (UBEs), handles interoperability requests that arrive as XML, runs embedded BI Publisher, and performs many other duties.'],
    points: [
      'With Object Configuration Manager (OCM) you can create separate Enterprise Server instances for different kinds of work, such as batch, interactive or XML. Any one instance can still do all of them if you configure it that way.',
      'OCM can also send third-party interface logic (the guide mentions Vertex and PC Miler) to a machine where that product is installed, while most interactive and batch logic runs on larger server-class machines.',
      'Enterprise Servers can be set to trust each other. One central security server can then authenticate users while their work runs on other Enterprise Server instances.',
    ],
    arch: 'The Enterprise Server is the central hub. It takes requests from many clients and from other Enterprise Server instances, talks to the database for transactions, and can be clustered for failover and hot swap.',
    refs: ['Administration Guide', 'Tools System Administration Guide', 'My Oracle Support document 1382706.1'] },
  { id: 'html', group: 'Base components', name: 'HTML Server (JAS)', need: 'core', plat: ALL, platNote: 'Runs on Oracle WebLogic Server or IBM WebSphere Application Server.',
    summary: ['Mainly the presentation layer, and one module of the web client solution. It also runs some Java logic, so it is often called the Java Application Server (JAS). HTML Server and JAS mean the same thing.'],
    points: [
      'The web client solution has two parts. An HTTP server (Oracle HTTP Server, IBM HTTP Server or Microsoft IIS) exposes the web client on a TCP/IP port. A J2EE application server (WebLogic or WebSphere) hosts the HTML Server as one or more JVMs that generate the pages and run part of the application logic.',
      'To run logic and draw screens, the HTML Server reads serialized object tables (F989998 and F989999). These hold the specifications in a form Java can use, produced by a JNI process from the metadata tables (F987*).',
      'Its own job is to build the HTML and fetch supporting files such as images and JavaScript. Users sign in at a URL that points to a particular HTML Server instance, and their credentials are passed to the security server on the Enterprise Server.',
      'Application logic is written in Event Rules, stored as specifications and interpreted by the JVM. Event Rules can read business data directly and can call business functions.',
      'Business functions are written in ANSI C, so they do not run in the Java environment. They are sent to the Enterprise Server. Only about two dozen small, simple ones run on the HTML Server as Java plug-ins, for speed. Some logic also runs in the browser as JavaScript.',
      'The Enterprise Server and database must be installed and working before the HTML Server goes to production. The HTML Server does not replace the Enterprise Server: all UBEs and most business functions still run there.',
    ],
    arch: 'A web tier in front of the Enterprise Server, reading specifications and sending logic calls onward.',
    refs: ['HTML Server on WebLogic Reference Guide', 'HTML Server on WebSphere Reference Guide (Windows)'] },
  { id: 'database', group: 'Base components', name: 'Database Server', need: 'core', plat: ALL, platNote: 'Oracle Database on Linux, Solaris, Windows, AIX and HP-UX. SQL Server on Windows. DB2 on IBM i, AIX and Windows. Tools 9.2.9.6 was the last release to support HP-UX, and 9.2.26 and later do not.',
    summary: ['The server and database software that store the data EnterpriseOne uses. There can be several data sources behind one installation. The database software keeps the data in tables that the applications access.'],
    points: [
      'Four database products are supported: Oracle Database, Microsoft SQL Server, IBM DB2 and IBM DB2 for Linux, Unix and Windows. The last is supported only on AIX and Windows.',
    ],
    arch: 'The database is the repository for every table the applications use.',
    refs: ['Oracle Certifications (My Oracle Support), product "Database Server"'] },

  // ---------------- System administration
  { id: 'deployment', group: 'System administration and monitoring', name: 'Deployment Server', need: 'core', plat: ['win'], platNote: 'Windows 64-bit, server or desktop editions.',
    summary: ['A complete installation has many parts: kernels on the Enterprise Server, Java components on web application servers, database tables and schemas, and development clients with local copies of objects. The platform matrix offers many choices for each, so the possible deployment scenarios can look daunting.',
      'The Deployment Server helps the architect and administrator plan the topology, deploy the components to the right servers, and roll out Electronic Software Updates and custom changes over the life of the installation, whichever platforms the parts run on.'],
    points: [],
    arch: 'A central point from which software and updates are distributed to the other components.',
    refs: ['Deployment Server Reference Guide for Enterprise Systems for Microsoft Windows'] },
  { id: 'servermanager', group: 'System administration and monitoring', name: 'Server Manager', need: 'core', plat: ALL, platNote: 'Console: Linux and Solaris on WebLogic; Windows on WebLogic, OC4J or WebSphere. Agent: all six platforms.',
    summary: ['A web application for managing the whole life cycle of EnterpriseOne server products. It has been available since Tools release 8.97 and supports the same application releases as those tools releases.'],
    points: [
      'From a browser you can manage configuration securely from anywhere, install, uninstall and update servers wherever they are, and start or stop EnterpriseOne servers, WebLogic servers or supported third-party J2EE servers from the Management Console.',
      'Configuration management: change settings for all managed servers with built-in help on each item.',
      'Configuration comparison: compare two or more servers to find differences, on any platform or location.',
      'Save and restore: capture a full configuration before changes.',
      'Software management: keep all tools releases in one place and copy them to remote servers.',
      'Logical grouping: group servers of any type (Enterprise, HTML, web) and keep a default template for each group.',
      'Tools release independence: newer Server Manager versions still manage tools releases back to 8.97.',
      'Audit history: a record of configuration changes, server starts and stops, and tools release updates, including who did each. It can be queried from the console.',
    ],
    arch: 'A web console plus agents. The console sends commands and information requests. Each agent passes commands to the local web or Enterprise Server and reports status and runtime data back.',
    refs: ['Tools Server Manager Guide'] },
  { id: 'ams', group: 'System administration and monitoring', name: 'Application Management Suite', need: 'optional', plat: ['lin', 'sol'],
    summary: ['Lets you monitor and manage EnterpriseOne through the Oracle Enterprise Manager interface, building on the monitoring that Server Manager already does.',
      'Enterprise Manager discovers every server Server Manager manages and presents them as one EnterpriseOne domain. Target types are Enterprise Server, HTML Server, Transaction Server, Business Services Server, Collaborative Portal Server, Data Access Driver and Data Access Server.'],
    points: [
      'It watches configuration files (jde.ini, the HTML Server ini, jdbj.ini, interop.ini and others) and can save and compare configurations for similar targets.',
      'It gathers runtime metrics such as user sessions, open applications, Java memory use, JDBj connections, kernel process metrics and prepared statement settings.',
      'Extra benefits: service level management, history and trending (usage, server metrics, uptime), better dashboards for administrators, reporting, and a single view of the whole topology.',
    ],
    arch: 'An Enterprise Manager console (OMS) and EM agents. Commands reach the HTML or Enterprise Server through Server Manager, and status flows back the same way.',
    refs: ['Enterprise Manager for JD Edwards EnterpriseOne plug-in (Oracle Certifications)'] },

  // ---------------- Integration
  { id: 'overview-int', group: 'Integration and interoperability', name: 'Integration overview', need: 'info', plat: [],
    summary: ['With over eighty application modules, EnterpriseOne still rarely covers every requirement of an enterprise, so integration matters most. It does not offer a single approach. It offers several patterns so the architect can choose the right one for each need.'],
    points: ['Business Services Server', 'Application Interface Services (AIS) Server', 'Transaction Server', 'Connectors for point-to-point integration', 'Batch interfaces for bulk data transfer'],
    arch: '', refs: [] },
  { id: 'bss', group: 'Integration and interoperability', name: 'Business Services Server', need: 'optional', plat: ALL, platNote: 'Runs on WebLogic or WebSphere.',
    summary: ['Provides interoperability with other Oracle applications and third-party systems by producing and consuming web services natively. It can also send XML over HTTP(S) in an asynchronous request and reply style when the other side cannot call web services. It runs on a J2EE server, and the services built for it are written in Java.',
      'Published business services expose EnterpriseOne business logic for transactions such as journal entries, exchange rates, accounts payable vouchers, inventory look-ups, pricing and sales orders, through an XML document interface.'],
    points: [
      'Patterns supported: service provider, service consumer and event notification.',
      'Lifecycle: a business service is created on the development client with EnterpriseOne tooling and JDeveloper. Object Management Workbench controls add, check-in, check-out, get, restore and delete. It is compiled into a deployable artifact during the package build. Server Manager deploys that artifact to a business services server, and later client installs include new or updated services.',
    ],
    arch: 'Sits between the other EnterpriseOne servers and outside systems. A second diagram in the guide shows the build and deploy lifecycle.',
    refs: ['Tools Business Services Server Reference Guide', 'Business Services Development Guide', 'Business Services Development Methodology Guide', 'Tools Interoperability Guide', 'Interoperability Reference Implementations Guide'] },
  { id: 'ais', group: 'Integration and interoperability', name: 'Application Interface Services (AIS) Server', need: 'optional', plat: ALL, platNote: 'Runs on WebLogic or WebSphere.',
    summary: ['Offers JSON over REST, a light interface used by AIS clients such as mobile enterprise apps, AIS Java API clients and Internet of Things devices to work with EnterpriseOne applications and forms. It needs an AIS configuration with the EnterpriseOne HTML Server.',
      'From Tools 9.2.1 the AIS Server is also the communication channel for Oracle JET components running inside UX One pages.'],
    points: [
      'Orchestrator Studio 9.2.4 is deployed with AIS Server 9.2.4.0 and opened from the AIS Server URL, so it needs no separate installation.',
    ],
    arch: 'The AIS Server is the interface between AIS clients and EnterpriseOne.',
    refs: ['Application Interface Services Server Reference Guide', 'Tools REST API for AIS Server Guide', 'AIS Client Java API Developers Guide', 'Tools Orchestrator Guide', 'UX One Deployment and Development Guide'] },
  { id: 'txn', group: 'Integration and interoperability', name: 'Transaction Server', need: 'optional', plat: ALL, platNote: 'Runs on WebLogic or WebSphere.',
    summary: ['A key part of the Real Time Event (RTE) notification system. RTE extends normal transaction processing to capture transaction data and deliver it to outside parties, which is called outbound notification.'],
    points: [
      'Event: the data structure and values in binary and XML form, in single or aggregate format.',
      'Event category: decides how event data is processed (RTE, XAPI, Z-file and so on).',
      'Transport type: how the event is delivered (Java connector, COM connector, JDENET, MQ Series, JMS topic and others).',
      'Subscriber: the third party that wants the event, tied to a transport type.',
      'Generation: a business function calls the JdeIEO_EventFinalize API, the event is inserted into table F90710, and a JDENET message tells the RTE server to transfer it.',
      'Transfer: events can be sequenced in several ways, using a JMS bean-managed transaction.',
      'Processing and delivery: the binary data structure becomes XML and goes to every interested subscriber for its transport type.',
    ],
    arch: 'Receives events from the Enterprise Server and delivers them to subscribers.',
    refs: ['Transaction Server Reference Guide', 'Interoperability Reference Implementations Guide', 'Tools Interoperability Guide'] },
  { id: 'connectors', group: 'Integration and interoperability', name: 'Connectors (point to point)', need: 'optional', plat: ALL, platNote: 'Run on the Enterprise Server, so its platforms apply.',
    summary: ['Component-based, point-to-point models that let third-party applications and EnterpriseOne share logic and data. They accept inbound XML requests, expose business functions for reuse and return XML.'],
    points: [
      'Java connector: Java is portable, so EnterpriseOne functionality is easy to tie into Java applications. The dynamic Java connector supports real-time event processing.',
      'COM connector: fully compliant with the Microsoft component object model, for Visual Basic and VC++ applications. It also supports real-time events.',
      'Benefits: scalability, multi-threading and concurrent users.',
    ],
    arch: '', refs: ['Tools Interoperability Guide'] },
  { id: 'batchif', group: 'Integration and interoperability', name: 'Batch interfaces', need: 'optional', plat: ALL, platNote: 'Run on the Enterprise Server.',
    summary: ['Batch means processing many transactions together, usually moving bulk data, often scheduled and non-interactive. EnterpriseOne offers several batch models, each with one or more ways to reach EnterpriseOne data.'],
    points: ['Interface tables', 'Electronic Data Exchange', 'Table conversions', 'Output Stream Access', 'Open Data Access'],
    arch: '', refs: ['Tools Interoperability Guide'] },

  // ---------------- Reporting
  { id: 'ube', group: 'Reporting', name: 'Universal Batch Engine', need: 'core', plat: ALL, platNote: 'Runs on the Enterprise Server. Report Design Aid runs on a development workstation with 64-bit Windows desktop.',
    summary: ['A fully integrated reporting engine that produces output from any transactional data in the database: employee data, receivables and payables, financials, product information. Reports can describe the business, such as profitability, or act as documents, such as invoices and pay checks.',
      'The engine runs reports that users submit, that are scheduled, or that other applications launch. Because it runs them, reports are usually called UBEs.'],
    points: [
      'Many predesigned reports ship with the product. Report Design Aid lets users modify them or create new ones.',
      'Reports that mainly change data are batch processes. A single report can combine reporting and batch processing. The system treats both as batch applications.',
    ],
    arch: '', refs: ['Tools Report Design Aid Guide', 'Tools Batch Versions Guide'] },
  { id: 'bip', group: 'Reporting', name: 'Oracle BI Publisher', need: 'optional', plat: ALL, platNote: 'Embedded BI Publisher runs on all six. A standalone BI Publisher can use the Data Access Driver.',
    summary: ['Embedded BI Publisher brings Oracle BI Publisher into EnterpriseOne life cycle management, so reports are created, managed and run with EnterpriseOne tools. It lowers the cost of producing, customising and maintaining business documents. It is built on the open XSL-FO standard and supports charts, formulas, watermarks and graphics. Users build formats with familiar desktop tools.',
      'The Universal Batch Engine selects data, applies logic and writes XML. BI Publisher then formats that XML with templates for fonts, layout, graphics and distribution to print and electronic outputs.'],
    points: [
      'How it works: the UBE produces XML and sends it to a BI Publisher kernel in EnterpriseOne, which hosts the embedded BI Publisher JVM. The kernel combines the XML, the report template and translation data to create the outputs. They are stored and, depending on configuration, printed or emailed.',
      'Standalone use: the BI Publisher desktop application can build custom reports from EnterpriseOne data. EnterpriseOne supplies a Data Access Driver, a JDBC data source plug-in, so standalone BI Publisher can read EnterpriseOne data.',
    ],
    arch: '', refs: ['Tools BI Publisher for JD Edwards EnterpriseOne Guide'] },
  { id: 'ovr', group: 'Reporting', name: 'One View Reporting', need: 'optional', plat: ['lin', 'sol', 'win', 'hp', 'aix'],
    summary: ['An easy way to reach data and produce reports with Oracle BI Publisher. End users build and run personal reports from inside interactive applications, typically for their own role and on a regular schedule. Users choose data selection, sequence, columns and visualisations such as charts, tables and graphs, and BI Publisher layouts control the formatting.',
      'Typical uses are sales, customer, supplier and employee reports.'],
    points: [
      'It can use standard or custom find/browse forms, and One View applications that use joined business views to read several tables. Those forms combine transaction and master data in ways that were not possible before. Data Browser can also be used to find data and produce One View reports.',
      'The guide includes a lifecycle diagram and a server diagram showing how the HTML Server, the BI Publisher server and a report run interact.',
    ],
    arch: '', refs: ['Tools One View Administration Guide', 'One View Reporting functional content overview'] },

  // ---------------- Security
  { id: 'security', group: 'Security', name: 'Security Server', need: 'core', plat: ALL,
    summary: ['Runs on an Enterprise Server in its own internal process. A security table on the database server holds the user ID and password, the system user and password used to reach each database, how often passwords must change, and when they last changed.'],
    points: [
      'Define a security record for each user, by group or individually. It is best to map many users to the same system user, which makes database user administration simpler.',
      'Before release 9.2.2 you could set up unified logon, which uses Windows authentication so users do not retype credentials.',
      'The HTML Server acts as the security go-between. It connects to the security server to authenticate web users, switches to a secondary security server if the primary is down (with the right ini settings), warns Java/HTML, Portal and Interoperability clients about expired passwords (an Interoperability sign-in simply fails without a reason), logs an error after the allowed number of failed attempts set in table F98OWSEC, lets Java/HTML and Portal users change names and passwords, encrypts JDENET messages between the two security servers, and keeps a valid session open until sign-off or expiry.',
      'To a web user, signing in and out feels the same as on Windows, UNIX or IBM i.',
    ],
    arch: 'A dedicated process on the Enterprise Server, fronted by the HTML Server security component.',
    refs: ['Tools Security Administration Guide'] },
  { id: 'ldap', group: 'Security', name: 'LDAP', need: 'optional', plat: ALL,
    summary: ['LDAP is an open protocol that directory services use to manage user profiles, IDs and passwords across several systems. EnterpriseOne can use an LDAP version 3 directory to manage user profiles and user-role relationships, administered with a third-party LDAP tool.'],
    points: [
      'Benefits: a central repository and administration point for user profiles shared across applications, and less complexity because users keep fewer passwords and administrators use fewer tools.',
      'LDAP support does not provide single sign-on. Some profile information cannot be held in LDAP and stays with the EnterpriseOne server, so two separate profiles may exist and the administrator maintains the EnterpriseOne one.',
      'The security kernel on the Enterprise Server checks the LDAP server when LDAP is enabled in the [SECURITY] section of jde.ini. Otherwise it checks the Enterprise Server database.',
    ],
    arch: '', refs: ['Tools Security Administration Guide'] },
  { id: 'sso', group: 'Security', name: 'Single Sign-on', need: 'optional', plat: [], platNote: 'Works with the HTML Server running on Oracle WebLogic Server.',
    summary: ['Lets users open EnterpriseOne without retyping a user ID and password. It also raises security because passwords no longer pass between sub-systems.',
      'Integration with Oracle Access Manager is an alternative to the native sign-on screen. Benefits include long user IDs and passwords, Windows native authentication, and single sign-on with other Oracle and third-party applications.'],
    points: [
      'An Oracle Access Manager WebGate is installed on an Oracle HTTP Server and must be set to protect the URLs used to reach the HTML Server.',
    ],
    arch: 'Oracle Access Manager sits in front of the HTML Server and replaces its sign-on page.',
    refs: ['Tools Security Administration Guide', 'Oracle Access Manager certifications'] },

  // ---------------- Portal and search
  { id: 'portal', group: 'Portal and search', name: 'Portal', need: 'optional', plat: ALL, platNote: 'Oracle WebCenter Portal on Linux, Solaris, Windows, HP-UX and AIX. IBM WebSphere Portal on IBM i.',
    summary: ['A portal is a customisable web application that gathers content and applications into one entry point. A portlet is a web component managed by a container that produces dynamic content. Some portlets follow standards (JSR-168, WSRP) and others belong to a particular portal product (JPDK).',
      'Supported portal servers are Oracle WebCenter Portal and IBM WebSphere Portal.'],
    points: [
      'EnterpriseOne portals are based on WSRP. The producer is a web service that offers portlets, and in EnterpriseOne the HTML Server is the WSRP producer. Many modules ship ready-made portlets, such as Employee Self-Service and Customer Self-Service, which run in the HTML Server.',
      'The consumer is the web service client that calls the producer and lets users work with portlets. The two supported portal products act as WSRP consumers.',
      'Use Server Manager to deploy the HTML web client as a WSRP producer. An option controls whether WSRP components are installed, and the default is on. Changing the ini setting afterward does nothing until you redeploy.',
      'To use it, log in to the consumer, register the producer by its WSDL (the HTML Server URL), then build portal pages from the registered producer’s portlets.',
    ],
    arch: '', refs: ['Tools IBM WebSphere Portal Reference Guide', 'Creating a custom portal with the WebCenter framework (how-to)'] },
  { id: 'ses', group: 'Portal and search', name: 'Secure Search', need: 'optional', plat: ['lin', 'sol', 'win', 'aix'], platNote: 'These are the platforms for Oracle Secure Enterprise Search itself. It can work with EnterpriseOne on any certified platform.',
    summary: ['EnterpriseOne has a text search engine that builds an index from tables and their media objects. A search reads the index and returns the matching records. It uses a business view and data source pair to get table data.',
      'Indexes are folders on a file system, so they must be reachable by path from the Enterprise Server. Administrators set the base folder in Text Search Properties. The record search itself uses Oracle Secure Enterprise Search (SES).'],
    points: [
      'SES is a standalone, self-contained search server that indexes what its crawler finds. It has its own interface and administration and needs no SQL or DBA skills.',
      'Features: search across intranet sites, databases, IMAP email, document systems, applications and portals; secure crawling, indexing and searching; relevance ranking across mixed sources; analytics on results and usage; sub-second queries; easy administration.',
      'Flow: records from text-enabled business views are sent to SES as XML feeds and indexed under a source group named for the view and data source. Set properties in Text Search Properties (P95820A0), define business view data sources in the index build definition (P95800A) and build indexes with the Text Search Build report (R958001A).',
      'When a user searches, the text search kernel sends the query and source group name to SES, SES returns data to the kernel, and the HTML Server hands the result to the application.',
    ],
    arch: '', refs: ['Tools System Administration Guide', 'Tools Form Design Aid Guide'] },

  // ---------------- Clients
  { id: 'webclient', group: 'Clients', name: 'Web Client', need: 'core', plat: ['win'], platNote: 'Windows desktops (32 or 64-bit) and Apple macOS, with Internet Explorer, Firefox, Chrome or Microsoft Edge.',
    summary: ['End users reach every application through a web browser. The HTML Server delivers the interface as HTML and JavaScript. It is highly interactive: users enter and retrieve data, personalise the screen, keep favourites, view BI reports and pull in content from other web sources.'],
    points: [
      'Nothing extra is installed on the user’s desktop. Some optional features, such as importing or exporting grid data, may need third-party software such as Microsoft Office.',
    ],
    arch: '', refs: ['Tools Foundation Guide'] },
  { id: 'devclient', group: 'Clients', name: 'Development Client', need: 'core', plat: ['win'], platNote: '64-bit Windows desktop, a local WebLogic or WebSphere Express application server, an Oracle database for local objects, and Microsoft Visual Studio as the compiler.',
    summary: ['Also called the Web Development Client, Fat Client, Administrative Client, Windows client or workstation. It holds components that run as normal Windows programs, such as Active Console, Forms Design Aid and Report Design Aid, plus components that run in a browser.',
      'The guide uses two terms. The Web Client is the part that runs in a browser. The Development Client is the Windows components plus the Web Client.'],
    points: [
      'The web part runs inside an application server installed on the workstation, so developers can preview web applications before moving them to production. Supported servers are WebLogic and IBM WebSphere Express or WebSphere for Developers.',
      'A local database stores copies of objects under development. An integrated object management facility handles check-out, check-in and promotion through the object life cycle.',
    ],
    arch: '', refs: ['Tools Development Tools Overview Guide', 'Development Guidelines for Application Design Guide', 'Development Standards for Business Function Programming Guide', 'Development Client Installation Guide (WLS and WAS Express)'] },

  // ---------------- Java platform
  { id: 'java', group: 'Java platform', name: 'Java platform', need: 'core', plat: ALL, platNote: 'Several Java runtime versions are certified on all supported platforms. Check each product’s certification for supported JDK versions.',
    summary: ['Java is a family of products and specifications for building software and running it across platforms. Code compiles to bytecode that runs on a Java virtual machine, so one program runs the same on different hardware and operating systems. The JDK is for developers and the JRE is the set of libraries needed to run Java programs. EnterpriseOne has many Java components, so it needs a JRE or JDK.'],
    points: [
      'The HTML Server, Business Services Server and Transaction Server all deploy into a Java runtime managed by an application server (WebLogic or WebSphere).',
      'Oracle BI Publisher, used for One View or standalone report design, runs in a JRE inside WebLogic.',
      'Portal frameworks (WSRP consumers) such as WebCenter Portal and WebSphere Portal run in Java application servers and talk to the HTML Server, which is the WSRP producer.',
      'The Server Manager console runs in a Java application server and talks to agents on the other components through Java Management Extensions (JMX).',
      'The Enterprise Server needs no full Java application server, but it runs a JVM for certain Java functions that C or C++ programs call.',
      'Some web client features run as JavaScript in the browser.',
    ],
    arch: '', refs: ['Certifications tab on My Oracle Support', 'My Oracle Support document 1506201.1'] },
];
