# Creator 0.2 project format

The browser exports a JSON document with version 2 and build starter-v2. See [the validator](../creator/project.mjs) for exact field limits. The commercial city and older standalone workshop have different bindings.

- objects maps stable scene keys to edited state. Position, rotation in radians and scale are three-number arrays. Added entities use custom/ keys.
- bindings records persistent entity IDs. prefabs contains reusable added object descriptions.
- settings stores lighting, fog, drive tuning, smash rules and an optional delivery event.
- Imported model references are SHA-256 IDs. Their binary data stays in IndexedDB. Reimport identical files on another device.
- Projects contain at most 160 object edits and 40 prefabs. The browser validates the document and referenced models before accepting a replacement. Version 1 documents can migrate in memory when compatible.

To make a minimal fixture, start a new project, tint the Peppermint wall and export. Compare it with a second export after changing the tint. Play state, renderer resources and event handlers belong outside this file. Keep separate JSON backups for each revision.
