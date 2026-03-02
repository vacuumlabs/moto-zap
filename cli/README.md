# MotoSwap CLI

CLI for MotoSwap pools on OPNet testnet.

**Build `common` first** (from repo root):

```bash
npm run build -w common
```

**Run the CLI:** use `npm run cli` and pass arguments after `--`:

```bash
npm run cli -- -h
```

Use `--` so npm forwards flags to the script (e.g. `-h` for help).

**Example (zap-in):**

```bash
npm run cli zap-in -- \
  -a 0xfd4473840751d58d9f8b73bdd57d6c5260453d5518bd7cd02d0a4cf3df9bf4dd \
  -b 0xb09fc29c112af8293539477e23d8df1d3126639642767d707277131352040cbb \
  -i 1000000000000000000000 \
  -d b_to_a \
  -s 5 \
  -m "word1 word2 ... word12"
```
