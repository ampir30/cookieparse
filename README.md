# cookieparse

Parse `Set-Cookie` response headers into a table with expiry, domain, and flag columns.

```sh
node --experimental-strip-types src/cli.ts headers.txt
```

Input is one header per line; blank lines and `#` comments are ignored.

```sh
npm test
```
