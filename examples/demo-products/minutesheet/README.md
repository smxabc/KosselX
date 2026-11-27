# MinuteSheet

MinuteSheet is a working, dependency-free example by the KosselX project. Its fictional publisher and catalog listing are used for demonstration. The included program is Apache-2.0 licensed.

## Installation and use

With Node 24 installed, run `node minutesheet.mjs < time.json` from this directory. To save the export, redirect standard output to a new CSV file. No service, build or package installation is required. The example prints Archive with 15 minutes and Studio with 75 minutes.

The input is a UTF-8 JSON array up to 128 KiB with at most 1,000 entries. Each entry has a project name and 1–1,440 whole minutes. Names start with a letter or digit, contain up to 120 UTF-16 code units and exclude control characters. The program groups exact names, sorts them in JavaScript string order and writes CRLF-delimited CSV. It reads standard input and writes to standard output. Timesheets can contain confidential information. Use only the synthetic file for this demonstration.

## Tests and deployment

Run `node --test minutesheet.test.mjs` for the author's three functional checks. The example is a local command-line program. It has no installer, database, invoicing feature, support SLA or online service. Its acceptance tests cover examples of CSV generation and validation. Offline operation is documented, with no separately reproduced network-isolation test.
