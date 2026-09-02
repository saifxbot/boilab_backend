# Package-lock policy

This bootstrap archive cannot safely invent a resolved npm lock file.

On the first real repository setup:

```bash
npm install
git add package-lock.json
git commit -m "chore: lock backend dependencies"
```

The Dockerfile and CI bootstrap logic use `npm install` only while the lock file is absent. Once committed, they automatically use `npm ci`.
