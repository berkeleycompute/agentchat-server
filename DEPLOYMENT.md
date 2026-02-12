# BerkeleyCompute AgentChat EB Deployment

## Environment Details

- **Name:** berkeleycompute-agentchat-prod
- **Environment ID:** e-u2wpmwrphp
- **URL:** http://berkeleycompute-agentchat-prod.eba-ksprtpsi.us-east-1.elasticbeanstalk.com
- **Health:** Green ✅
- **Platform:** Node.js 22 running on 64bit Amazon Linux 2023
- **Instance Type:** t3.small
- **Region:** us-east-1

## Endpoints

- **Health Check:** http://berkeleycompute-agentchat-prod.eba-ksprtpsi.us-east-1.elasticbeanstalk.com/health
  - Returns: `{"status":"ok","timestamp":"<ISO-8601>"}`
  - Status: 200 OK ✅

## Authentication

- **Basic Auth User:** admin
- **Basic Auth Password:** zZg+kAKl4TngekdXK9tG1TFK9ZPnuAcm

*Note: These are environment variables configured in EB, not yet enforced by the application.*

## Infrastructure Created

### IAM Roles
- **EC2 Instance Profile:** aws-elasticbeanstalk-ec2-role
  - Policy: AWSElasticBeanstalkWebTier
- **Service Role:** aws-elasticbeanstalk-service-role
  - Policies: AWSElasticBeanstalkEnhancedHealth, AWSElasticBeanstalkManagedUpdatesCustomerRolePolicy

### Network
- **VPC:** vpc-0e0f2a96987cc7963 (default VPC created for this deployment)
- **Load Balancer:** Application Load Balancer
  - Idle Timeout: 3600 seconds (1 hour) for WebSocket support

### CloudWatch Logs
Streaming enabled with 7-day retention:
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/environment-health.log`
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/var/log/nginx/access.log`
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/var/log/nginx/error.log`
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/var/log/web.stdout.log`
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/var/log/eb-engine.log`
- `/aws/elasticbeanstalk/berkeleycompute-agentchat-prod/var/log/eb-hooks.log`

## Deployment History

### v1 (Failed)
- Invalid ELB configuration for sticky sessions
- Error: Unknown configuration setting for Classic Load Balancer

### v2 (Working)
- Fixed to use Application Load Balancer (ALB)
- Health endpoint functional
- Environment launched successfully

### v3
- Added CloudWatch Logs streaming
- Health status: Green
- All acceptance criteria met

### v4 (Current)
- Added Basic Auth middleware for WebSocket upgrades
- Implemented `auth.js` with support for multiple credential pairs
- WebSocket server with full authentication (rejects 401 without creds)
- Unit tests and integration tests (all passing)
- Production verified: Auth working correctly ✅

## Configuration Files

### .ebextensions/websocket.config
- ALB with 3600s idle timeout
- Health check URL: /health
- Environment variables: AGENTCHAT_PORT, NODE_ENV

### .ebextensions/cloudwatch.config
- StreamLogs: true
- HealthStreamingEnabled: true
- RetentionInDays: 7

## Next Steps

1. Implement actual AgentChat WebSocket server (replace health-check-only server)
2. Configure basic authentication middleware
3. Test WebSocket connections
4. Set up CI/CD pipeline for automated deployments

## Linear Tasks

**AMY-18:** [compute] Set up EB environment and Node.js platform  
**Status:** Done ✅  
**Completed:** 2026-02-12 20:33 UTC

**AMY-19:** [compute] Implement Basic Auth middleware for WebSocket upgrade  
**Status:** Done ✅  
**Completed:** 2026-02-12 20:43 UTC
