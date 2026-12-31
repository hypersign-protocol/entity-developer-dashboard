# entity developer dashboar service
cd /Users/hermit/code/hm/hs/entity-developer-dashboard-service
pm2 start --name entity-developer-dashboard-service 'npm run start:dev'

# KYC service
cd /Users/hermit/code/hm/hs/hypersign-kyc-service
pm2 start --name hypersign-kyc-service 'npm run start:dev'

# SSI service
cd /Users/hermit/code/hm/hs/entity-ssi-api-service
pm2 start --name entity-ssi-api-service 'npm run start:dev'

