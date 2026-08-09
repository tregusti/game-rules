# vendor

Third-party code committed to the repo so the browser and the tests load the
same file by relative path, with no package manager, import map or bundler in
between.

## marked.esm.js

[marked](https://github.com/markedjs/marked) v12.0.2, MIT licensed — the GFM
parser behind `src/game.js`.

To update, pick the version and re-copy the ESM build:

```sh
npm pack marked@12 --pack-destination /tmp
tar -xzOf /tmp/marked-12.*.tgz package/lib/marked.esm.js \
  | sed '/^\/\/# sourceMappingURL=/d' > vendor/marked.esm.js
npm test
```

The `sed` drops the source map reference, since the `.map` file is not vendored.
Bump the version recorded above when you do this.
