# System Context and Container Design

## Purpose and scope

The Medar Patient Experience Platform collects multilingual feedback through opaque location-specific QR sources, preserves the exact survey and organizational context answered, supports scoped service-recovery cases, and provides governed reporting. Version 1 is a Modular Monolith. External integrations shown as future boundaries are not Version 1 capabilities.

## Actors and external systems

| Actor or system | Boundary and access |
| --- | --- |
| Patient respondent | Public, unauthenticated, mobile-first access; resolves an opaque QR code and submits one validated response |
| Staff user | Authenticated through Microsoft Entra ID; uses one shared dashboard; all data and commands are backend permission/scope controlled |
| Scheduled operator/Worker | Internal workload identity; runs reports, notifications, outbox delivery, and recoverable asynchronous work |
| Microsoft Entra ID | External staff identity provider; mutable claims do not grant application authorization |
| Email provider | External delivery boundary for detail-free report summaries and secure-dashboard links |
| Azure Key Vault | Protected key/secret boundary reached through Managed Identity in production under DEC-023 |
| Azure Blob Storage | Generated report/export artifact boundary under DEC-020/021/030 |
| Application Insights / Log Analytics | Technical telemetry boundary; never an audit or patient-content store |
| HIS, Microsoft Teams, Power BI, SMS/WhatsApp, visit-token provider | Future versioned connectors only; explicitly outside Version 1 |

## System context

```mermaid
flowchart LR
    P["Patient respondent\npublic, unauthenticated"] -->|"opaque QR; localized survey"| S["Medar Patient Experience Platform\nVersion 1 Modular Monolith"]
    U["Authorized staff"] -->|"SSO session; scoped operations"| S
    S -->|"OIDC/OAuth identity"| E["Microsoft Entra ID"]
    S -->|"summary email; no patient detail"| M["Email provider"]
    S -->|"key operations"| K["Azure Key Vault"]
    S -->|"report/export artifacts"| B["Azure Blob Storage"]
    S -->|"sanitized technical telemetry"| T["Application Insights / Log Analytics"]
    S -. "future versioned outbox connectors" .-> F["HIS / Teams / Power BI / SMS-WhatsApp / visit tokens\nOUT OF SCOPE FOR VERSION 1"]
```

## Container model

```mermaid
flowchart TB
    subgraph Edge["Public/enterprise edge - exact production topology DEC-027"]
      FD["Azure Front Door Premium + WAF"]
    end
    subgraph App["Application trust boundary"]
      WEB["Next.js web\npatient UI + shared staff dashboard"]
      API["NestJS modular API\nauthoritative validation and policy"]
      WRK["Worker\nschedules, reports, notifications, delivery"]
    end
    subgraph Data["Private data-services boundary"]
      DB[("PostgreSQL\nbusiness data + audit/outboxes + job state")]
      BLOB[("Azure Blob Storage\ngenerated artifacts")]
      KV["Azure Key Vault\nkeys and secrets"]
    end
    PAT["Patient"] -->|"HTTPS public routes"| FD
    STAFF["Staff"] -->|"HTTPS authenticated routes"| FD
    FD --> WEB
    WEB -->|"internal HTTPS API calls"| API
    API -->|"transactional persistence"| DB
    WRK -->|"claim jobs/outbox; persist outcomes"| DB
    WRK --> BLOB
    API --> KV
    WRK --> KV
    API --> TEL["Application Insights"]
    WRK --> TEL
    WRK --> EMAIL["Email provider"]
    API -. "integration outbox only" .-> FUT["Future connectors - not V1"]
```

The web container owns presentation and client-side usability validation, never authorization or business rules. The API owns server validation, policy evaluation, business transactions, and persistence access. The Worker invokes documented application capabilities and must not bypass module rules by editing business tables directly.

## Trust-boundary model

```mermaid
flowchart LR
    subgraph Public["Untrusted public zone"]
      PA["Patient browser"]
      QR["Opaque public QR code"]
    end
    subgraph StaffZone["External enterprise identity zone"]
      SB["Staff browser"]
      EN["Microsoft Entra ID"]
    end
    subgraph AppZone["Medar application zone"]
      ED["WAF / approved ingress"]
      W["Next.js"]
      A["NestJS API"]
      J["Worker"]
    end
    subgraph DataZone["Private restricted data zone"]
      PG[("PostgreSQL")]
      BS[("Blob Storage")]
      AK["Key Vault"]
    end
    subgraph External["External service zone"]
      EM["Email provider"]
      AI["Telemetry"]
      FI["Future integrations - not V1"]
    end
    QR --> PA -->|"rate-limited HTTPS; no identity"| ED
    SB -->|"SSO"| EN --> SB
    SB -->|"secure session HTTPS"| ED
    ED --> W --> A
    A --> PG
    J --> PG
    A --> AK
    J --> BS
    J -->|"minimized summary"| EM
    A -->|"sanitized diagnostics"| AI
    J -->|"sanitized diagnostics"| AI
    PG -. "versioned outbox; future only" .-> FI
```

## Traffic and control rules

- **Public patient traffic:** only allowlisted public routes; generic localized errors; bounded payloads; server validation; idempotency and abuse controls; no internal identifiers or existence disclosure.
- **Authenticated staff traffic:** Entra-authenticated secure session plus centralized backend policy for every list, detail, aggregate, export, and mutation.
- **Internal application traffic:** explicit application interfaces; correlation IDs; service/workload identity where applicable; no direct cross-module table reads.
- **Data services:** PostgreSQL and Key Vault are never public. Blob artifacts require authorized, expiring access once DEC-020/030 are approved.
- **External services:** email receives no patient detail; telemetry excludes sensitive content; future connectors consume versioned outbox contracts only.

## Outbox placement

The integration outbox is written atomically with the producing business transaction. The audit event and audit-outbox delivery record are likewise appended in the protected transaction. Delivery retries may update delivery-control records but must never alter the original event meaning. Requirements: `FR-RESP-006`, `FR-INT-002`-`006`, `SEC-AUDIT-001`-`006`.

## Open production boundaries

Exact Azure region/tier (DEC-026), ingress/network/egress topology (DEC-027), resilience (DEC-028), operational ownership (DEC-029), cryptography (DEC-023), and artifact policy (DEC-020/021/030) remain production gates. This design does not select placeholder values for them.
