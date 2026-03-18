# Use official Node.js image
FROM node:20-slim

# Set working directory
WORKDIR /app

# Copy package files first (for caching)
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application code
COPY . .

# Copy dataset into container
COPY pemsD7.csv /data/pemsD7.csv

# Environment variables
ENV MONGO_URI=mongodb://pems-mongodb:27017/
ENV CSV_PATH=/data/pemsD7.csv

# Expose port
EXPOSE 5000

# Start the app
CMD ["node", "app.js"]