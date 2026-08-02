# Deploy to Vercel (Frontend)
vercel --prod

# Deploy to Railway (Backend)
railway deploy

# Or use Docker
docker build -t elementedge-backend .
docker run -p 5001:5001 -e NODE_ENV=production elementedge-backend