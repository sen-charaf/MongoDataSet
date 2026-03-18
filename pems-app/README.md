### 1. Network + Volume

```bash
docker network create pems-net
docker volume create pems-mongo-data
```

### 2. Build des 3 images

```bash
# MongoDB
docker build -t pems-mongodb:latest ./mongodb

# Backend (copier le CSV dans le contexte d'abord)
cp data/pemsD7.csv backend/pemsD7.csv
docker build -t pems-backend:latest ./backend
rm backend/pemsD7.csv

# Frontend
docker build -t pems-frontend:latest ./frontend
```

### 3. Lancer les 3 conteneurs

```bash
# 1 — MongoDB
docker run -d \
  --name pems-mongodb \
  --network pems-net \
  -v pems-mongo-data:/data/db \
  -p 27017:27017 \
  pems-mongodb:latest

# 2 — Backend
docker run -d \
  --name pems-backend \
  --network pems-net \
  -e MONGO_URI="mongodb://pems-mongodb:27017/" \
  -e CSV_PATH="/data/pemsD7.csv" \
  -p 5000:5000 \
  pems-backend:latest

# 3 — Frontend
docker run -d \
  --name pems-frontend \
  --network pems-net \
  -p 80:80 \
  pems-frontend:latest
```

### 4. Accès

| Service   | URL                   |
| --------- | --------------------- |
| Interface | http://localhost      |
| API       | http://localhost:5000 |
| MongoDB   | localhost:27017       |

---

## Arrêter

```bash
# ou manuellement :
docker stop pems-frontend pems-backend pems-mongodb
docker rm   pems-frontend pems-backend pems-mongodb
```
