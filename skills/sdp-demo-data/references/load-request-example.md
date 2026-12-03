# Load request example

One `CREATE_LOAD_AND_SUBMIT` body for a fictional cycling-club network, with the three
parent kinds: `Club` is a basic entity (key `ClubCode`), `Rider` is fuzzy-matched, and
`Membership` is a basic child of both. The format rules are in
[load-request](recipes/load-request.md). Runtime-validated shape on a SaaS sandbox,
October 2026; the names here are synthetic.

```json
{
  "action": "CREATE_LOAD_AND_SUBMIT",
  "programName": "demo-data",
  "loadDescription": "Demo data, publisher REGISTRY",
  "jobName": "CertifyRideNetwork",
  "persistOptions": {
    "defaultPublisherId": "REGISTRY",
    "missingIdBehavior": "GENERATE",
    "persistMode": "ALWAYS",
    "responsePayload": "SUMMARY",
    "optionsPerEntity": {
      "Club": { "enrichers": [], "validations": [] },
      "Rider": { "enrichers": [], "validations": [] },
      "Membership": { "enrichers": [], "validations": [] }
    }
  },
  "persistRecords": {
    "Club": [
      { "ClubCode": "LYON-01", "ClubName": "Velo Club Lyon", "Address.City": "Lyon", "Active": true }
    ],
    "Rider": [
      { "SourceID": "R-1001", "FirstName": "Léa", "LastName": "Martin",
        "Email": "lea.martin@<domain>", "Phone": "+33 6 12 34 56 78", "RegisteredAt": "2026-03-01T09:00:00.000Z" }
    ],
    "Membership": [
      { "MembershipID": 5001, "FID_Club": "LYON-01",
        "SourceID_Rider": "R-1001", "PublisherID_Rider": "REGISTRY",
        "StartDate": "2026-03-01", "Level": "COMPETITION", "AnnualFee": 120.0 }
    ]
  }
}
```

In practice the reference data (`Club`) goes in its own load before the others, and each
publisher gets its own load with its own `defaultPublisherId`.
