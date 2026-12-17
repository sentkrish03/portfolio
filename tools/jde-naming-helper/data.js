// Commonly used JD Edwards EnterpriseOne names. This is a quick reference, not the full Data Dictionary:
// always confirm against your own environment (Data Dictionary, Object Librarian) before relying on a name.

// [table, column prefix, description]
export const TABLES = [
  ['F0004', 'DT', 'User Defined Code Types'],
  ['F0005', 'DR', 'User Defined Codes'],
  ['F0006', 'MC', 'Business Unit Master'],
  ['F0010', 'CC', 'Company Constants'],
  ['F0013', 'CR', 'Currency Codes'],
  ['F00165', 'GD', 'Media Object Storage'],
  ['F0101', 'AB', 'Address Book Master'],
  ['F0111', 'WW', "Address Book Who's Who"],
  ['F0115', 'WP', 'Address Book Phone Numbers'],
  ['F0116', 'AL', 'Address by Date'],
  ['F03012', 'AI', 'Customer Master by Line of Business'],
  ['F0311', 'RP', 'Accounts Receivable Ledger'],
  ['F0401', 'A6', 'Supplier Master'],
  ['F0411', 'RP', 'Accounts Payable Ledger'],
  ['F0901', 'GM', 'Account Master'],
  ['F0902', 'GB', 'Account Balances'],
  ['F0911', 'GL', 'Account Ledger'],
  ['F1201', 'FA', 'Asset Master'],
  ['F3002', 'IX', 'Bill of Material Master'],
  ['F3111', 'WM', 'Work Order Parts List'],
  ['F3112', 'WL', 'Work Order Routing'],
  ['F4100', 'LM', 'Location Master'],
  ['F4101', 'IM', 'Item Master'],
  ['F4102', 'IB', 'Item Branch'],
  ['F4104', 'IV', 'Item Cross Reference'],
  ['F4105', 'CO', 'Item Cost'],
  ['F4106', 'BP', 'Item Base Price'],
  ['F41021', 'LI', 'Item Location'],
  ['F4111', 'IL', 'Item Ledger (Card File)'],
  ['F4201', 'SH', 'Sales Order Header'],
  ['F4211', 'SD', 'Sales Order Detail'],
  ['F4301', 'PH', 'Purchase Order Header'],
  ['F4311', 'PD', 'Purchase Order Detail'],
  ['F4801', 'WA', 'Work Order Master'],
];

// [system code, name]
export const SYSTEMS = [
  ['00', 'Foundation Environment'],
  ['01', 'Address Book'],
  ['03B', 'Accounts Receivable'],
  ['04', 'Accounts Payable'],
  ['09', 'General Accounting'],
  ['12', 'Fixed Assets'],
  ['30', 'Product Data Management'],
  ['31', 'Shop Floor Management'],
  ['34', 'Requirements Planning'],
  ['40', 'Distribution Foundation (shared)'],
  ['41', 'Inventory Management'],
  ['42', 'Sales Order Management'],
  ['43', 'Procurement'],
  ['46', 'Warehouse Management'],
  ['48', 'Work Orders (Equipment / Plant Management)'],
  ['55–59', 'Reserved for customer-created systems'],
];

// [prefix, meaning, example]
export const OBJECTS = [
  ['P', 'Interactive application (program)', 'P4210 Sales Order Entry'],
  ['W', 'Form inside an application', 'W4210A'],
  ['R', 'Batch application (report / UBE)', 'R42800 Sales Update'],
  ['B', 'Business function (C code)', 'B4200310'],
  ['N', 'Business function (named event rules)', 'N4200310'],
  ['D', 'Data structure', 'D4211A'],
  ['V', 'Business view', 'V4211A'],
  ['F', 'Table', 'F4211'],
];
