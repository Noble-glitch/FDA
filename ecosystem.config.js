{
  "apps": [
    {
      "name": "elementedge-backend",
      "script": "src/server.js",
      "cwd": "/var/www/elementedge/backend",
      "env": {
        "NODE_ENV": "production",
        "PORT": 5001
      },
      "env_production": {
        "NODE_ENV": "production",
        "PORT": 5001
      },
      "instances": 1,
      "exec_mode": "fork",
      "max_memory_restart": "1G",
      "error_log": "/var/log/pm2/elementedge-backend-error.log",
      "out_log": "/var/log/pm2/elementedge-backend-out.log",
      "log_log": "/var/log/pm2/elementedge-backend.log",
      "merge_logs": true,
      "time": true,
      "autorestart": true,
      "watch": false
    },
    {
      "name": "elementedge-frontend",
      "script": "npm",
      "args": "start",
      "cwd": "/var/www/elementedge/frontend",
      "env": {
        "NODE_ENV": "production",
        "PORT": 3000
      },
      "env_production": {
        "NODE_ENV": "production",
        "PORT": 3000
      },
      "instances": 1,
      "exec_mode": "fork",
      "max_memory_restart": "1G",
      "error_log": "/var/log/pm2/elementedge-frontend-error.log",
      "out_log": "/var/log/pm2/elementedge-frontend-out.log",
      "log_log": "/var/log/pm2/elementedge-frontend.log",
      "merge_logs": true,
      "time": true,
      "autorestart": true,
      "watch": false
    }
  ]
}