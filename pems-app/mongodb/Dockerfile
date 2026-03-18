FROM mongo:7.0

# Create data directory
RUN mkdir -p /data/db

# Expose MongoDB port
EXPOSE 27017

# Use default mongo entrypoint
CMD ["mongod", "--bind_ip_all", "--port", "27017"]
