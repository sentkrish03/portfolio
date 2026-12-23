---
title: "MCP server for JD Edwards, explained with one real-world example"
date: 2026-12-23
category: Articles
summary: "What an MCP server is, what Oracle has said about one for JD Edwards, and how it could answer a customer's delivery question. Written for JDE developers and business analysts."
image: "/images/posts/jde-mcp-server.svg"
tags: ["JDE", "MCP", "AI", "Orchestrator", "Release 27"]
draft: false
---

A customer calls: "Can you ship 200 bikes by Friday?" In JD Edwards, answering that usually means checking availability, open purchase orders and other customers' demand on separate screens. This post uses that one question to explain what an MCP server is and where it could fit in JDE.

**Status in December 2026:** Oracle has announced plans for a JD Edwards MCP server, but it is not generally available yet. The example below shows how the pattern works. It is not a description of Oracle's final product.

# What is an MCP server?

MCP stands for Model Context Protocol. It is an open standard that gives AI assistants one common way to find and use tools in other systems.

An MCP server is the piece that sits in front of a system and tells the assistant three things:

- **What it can do.** For example, "check item availability".
- **What it needs.** For example, an item number and a branch/plant.
- **What came back.** The result, in a form the assistant can read.

If you know Orchestrator, you already know most of the idea. An orchestration has a name, inputs and outputs. MCP adds a standard way for an AI assistant to discover that orchestration and call it.

![The assistant asks the MCP server, which calls AIS and Orchestrator. JDE security and business logic still apply.](/images/posts/jde-mcp-flow.svg)

# What Oracle has said so far

- An MCP server for EnterpriseOne appears on Oracle's November 2026 roadmap, without a date or a detailed description.
- Partner reports describe two servers: one for AIS, which covers business data and orchestrations, and one for Server Manager, which covers administration.
- Each server can reportedly be turned on or off, with security controls over what a caller can do.
- Partners do not agree on timing. One says it comes with the Release 27 tools upgrade. Another says it will not be there immediately.

# The example: can we ship 200 bikes by Friday?

Maria works in customer service. Her customer wants 200 units of item 220 from branch/plant M30 by Friday. All names and numbers here are made up.

**Without MCP**, she checks item availability, looks up open purchase orders, reviews other sales orders and perhaps messages a buyer.

**With MCP**, she asks the assistant:

> Can we ship 200 of item 220 from M30 to customer 4242 by Friday?

This is what happens next:

1. The assistant sees which JDE tools Maria is allowed to use.
2. It calls **check availability**. There are 120 on hand and 40 are committed to other orders, so 80 are available.
3. It calls **get open purchase orders**. A receipt of 150 is promised for Thursday.
4. It adds the two together: 80 + 150 = 230, which covers the 200 requested.
5. It answers in plain language and says what the answer depends on.

> Yes, if Thursday's receipt arrives on time. You have 80 available now, and a purchase order for 150 is due Thursday. If it is late, you can ship 80 on Friday and the remaining 120 after it arrives. Shall I prepare the sales order for your review?

Maria decides. If she says yes, the assistant calls a third tool that creates the order through an orchestration, so the normal JDE validation still runs.

The assistant did not invent the stock figures. They came from JDE, and it only chose which tools to call and explained the result.

# For developers: what is behind it

Each tool can map to one orchestration:

- **check_availability** reads quantities by location (F41021)
- **get_open_purchase_orders** reads open purchase order lines (F4311)
- **create_sales_order** runs the sales order entry process (P42101 or P4210), not a direct insert into F4211

This is roughly how a tool describes itself to the assistant:

```
{
  "name": "check_availability",
  "description": "Stock for one item in a branch. Read-only.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "itemNumber":  { "type": "string" },
      "branchPlant": { "type": "string" }
    },
    "required": ["itemNumber", "branchPlant"]
  }
}
```

When Maria asks her question, the assistant sends:

```
{
  "method": "tools/call",
  "params": {
    "name": "check_availability",
    "arguments": { "itemNumber": "220", "branchPlant": "M30" }
  }
}
```

And the orchestration returns something small and clear:

```
{ "onHand": 120, "committed": 40, "available": 80, "uom": "EA" }
```

The description matters more than you might expect, because the assistant uses it to choose the tool. "Orchestration 17" tells it nothing. Good practice also includes:

- Returning readable dates and correct decimals, not Julian dates and raw stored values.
- Limiting how many rows come back.
- Running calls as the real user, so JDE security and the audit trail still mean something.
- Protecting create and update tools against duplicates, because a call may be retried.

# For business analysts: what to define

A tool is only as good as the business rule behind it. For Maria's question, someone has to decide:

- **What "available" means.** Does it subtract soft commitments, holds or safety stock?
- **Which receipts count.** Is a promised date enough, or must the supplier have confirmed it?
- **Who may ask.** Should every user see every branch/plant?
- **What needs approval.** Reading stock is low risk. Creating an order should need a person to confirm.
- **How to test it.** Write the questions users really ask, with the expected answers.

A simple template works well: *the question, the data needed, the rule, who can use it, and whether it changes anything in JDE*.

# Other questions that fit this pattern

- **Accounts payable:** "Why is this supplier invoice on hold?"
- **Manufacturing:** "Which work orders for this week are short of parts?"
- **Finance:** "Which accounts moved most against last month?"
- **CNC:** "Which server instances are down?" This is where a Server Manager MCP server could help.

# What MCP will not do

- It does not replace Orchestrator. It gives AI assistants a way to use it.
- It does not fix poor data. Wrong promised dates will still give wrong answers.
- It is not the right tool for high-volume interfaces. Fixed, repeatable loads still belong in orchestrations, business services or batch jobs.
- It does not remove the need for people to check. An assistant can choose the wrong tool or misread a result.

# How to prepare now

1. List ten questions your users ask every week.
2. Pick two or three that only read data.
3. Build or clean up an orchestration for each one, with clear names and descriptions.
4. Review the roles and AIS security behind them.
5. Follow Oracle's Release 27 announcements before you commit to a design.

This work is useful even if Oracle's plans change, because clean, documented orchestrations help every integration you have.

# Sources

- Oracle, [JD Edwards Roadmap (November 2026, PDF)](https://docs.oracle.com/cd/E84502_01/learnjde/asset/pdf/jde-roadmap.pdf)
- Quest Oracle Community, [Oracle JD Edwards Modernization Without Disruption](https://questoraclecommunity.org/learn/blogs/if26-oracle-jd-edwards-modernization-without-disruption-a-practical-path-forward/)
- Argano, [JD Edwards Release 27: Why Staying Current Is the Key](https://argano.com/insights/articles/jd-edwards-release-27-why-staying-current-is-the-key-to-redwood-java-21-and-ai.html)
- Terillium, [JD Edwards Release 27 Preview](https://terillium.com/jd-edwards-release-27-preview/)

This post is my own summary and opinion. Product plans and dates belong to Oracle and may change, so confirm them against Oracle's official announcements.
