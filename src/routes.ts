import { Router, Request, Response } from 'express'
import { authMiddleware } from './middlewares/auth'
import { prisma } from './lib/prisma'
import { adminMiddleware, managerMiddleware } from './middlewares/rbac'
import { cacheMiddleware, logoCacheMiddleware, photoCacheMiddleware } from './middlewares/cache'
import { register, login, googleLogin } from './modules/auth/auth.controller'
import {
  createPlayer,
  deletePlayer,
  getPlayerGoalMatches,
  getPlayerPresenceMatches,
  getPlayerStats,
  listPlayers,
  updatePlayer,
  getPlayerPhoto,
} from './modules/players/players.controller'

import {
  createMatch,
  deleteMatch,
  getMatchById,
  listMatches,
  updateMatch,
} from './modules/matches/matches.controller'

import { listMatchPresences, upsertMatchPresences } from './modules/presences/presences.controller'

import { getMatchLineup, saveMatchLineup } from './modules/matches/lineup.controller'

import { createMatchGoal, deleteGoal, listMatchGoals } from './modules/goals/goals.controller'

import {
  activateSeason,
  createSeason,
  deleteSeason,
  getActiveSeason,
  listSeasons,
  updateSeason,
} from './modules/seasons/seasons.controllers'

import {
  addSeasonPlayer,
  listSeasonPlayers,
  removeSeasonPlayer,
  replaceSeasonPlayers,
} from './modules/seasonPlayers/seasonPlayers.controllers'

import { dashboardRoutes } from './modules/dashboard/dashboard.routes'
import { financeMiddleware } from './middlewares/finance'
import {
  createTransaction,
  deleteTransaction,
  getContributionsRanking,
  getPlayerContributions,
  getFinanceSummary,
  getMatchFinance,
  listTransactions,
  updateTransaction,
  upsertMatchPlayerPayments,
} from './modules/finance/finance.controller'
import { getTeam, updateTeam, getTeamLogo } from './modules/teams/teams.controller'
import {
  createJoinRequest,
  listTeamRequests,
  respondToRequest,
  searchTeams,
  listTeamMembers,
  updateMemberRole,
  removeMember,
  joinTeamDirectly,
  selectTeam,
  createTeam,
} from './modules/teams/requests.controller'

import {
  createTeamRequest,
  listTeamCreationRequests,
  approveTeamRequest,
  rejectTeamRequest,
} from './modules/teams/creationRequests.controller'

import {
  getAdminDashboardStats,
  listAdminTeams,
  updateAdminTeam,
  deleteAdminTeam
} from './modules/admin/admin.controller'

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Authentication and Registration
 *   - name: Teams
 *     description: Team management and members
 *   - name: Players
 *     description: Player management and statistics
 *   - name: Matches
 *     description: Match discovery and management
 *   - name: Seasons
 *     description: Season management and active status
 *   - name: Dashboard
 *     description: Team statistics and overview
 */

export const routes = Router()

/**
 * @swagger
 * /dashboard:
 *   get:
 *     summary: Get team dashboard statistics
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: seasonId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Dashboard statistics }
 */
routes.use('/dashboard', authMiddleware, cacheMiddleware(), dashboardRoutes)

// Teams
/**
 * @swagger
 * /teams/active:
 *   get:
 *     summary: Get details of the current team
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Team details }
 */
routes.get('/teams/active', authMiddleware, cacheMiddleware(), getTeam)
routes.get('/teams/:id/logo', logoCacheMiddleware(), getTeamLogo)
import { getTeamStats } from './modules/teams/teamStats.controller'
routes.get('/teams/active/stats', authMiddleware, cacheMiddleware(), getTeamStats)

/**
 * ADMIN ROUTES
 */
routes.get('/admin/stats', authMiddleware, managerMiddleware, getAdminDashboardStats)
routes.get('/admin/teams', authMiddleware, managerMiddleware, listAdminTeams)
routes.patch('/admin/teams/:id', authMiddleware, managerMiddleware, updateAdminTeam)
routes.delete('/admin/teams/:id', authMiddleware, managerMiddleware, deleteAdminTeam)

/**
 * POST /teams/creation-requests
 */
routes.post('/teams/creation-requests', authMiddleware, createTeamRequest)

/**
 * GET /teams/creation-requests
 */
routes.get('/teams/creation-requests', authMiddleware, managerMiddleware, listTeamCreationRequests)

/**
 * POST /teams/creation-requests/:id/approve
 */
routes.post('/teams/creation-requests/:id/approve', authMiddleware, managerMiddleware, approveTeamRequest)

/**
 * POST /teams/creation-requests/:id/reject
 */
routes.post('/teams/creation-requests/:id/reject', authMiddleware, managerMiddleware, rejectTeamRequest)

/**
 * POST /teams - Create a new team (Manager only)
 */
routes.post('/teams', authMiddleware, managerMiddleware, createTeam)

/**
 * @swagger
 * /teams/active:
 *   patch:
 *     summary: Update team details (Admin only)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               logo: { type: string }
 *     responses:
 *       200: { description: Team updated }
 */
routes.patch('/teams/active', authMiddleware, adminMiddleware, updateTeam)

/**
 * @swagger
 * /teams/search:
 *   get:
 *     summary: Search for teams
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Search results }
 */
routes.get('/teams/search', searchTeams)

/**
 * @swagger
 * /teams/join:
 *   post:
 *     summary: Create a request to join a team
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [teamId]
 *             properties:
 *               teamId: { type: string }
 *     responses:
 *       201: { description: Join request created }
 */
routes.post('/teams/join', authMiddleware, createJoinRequest)
routes.post('/teams/join-direct', authMiddleware, joinTeamDirectly)
routes.post('/teams/select', authMiddleware, selectTeam)

/**
 * @swagger
 * /teams/active/requests:
 *   get:
 *     summary: List pending join requests for the active team (Admin only)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of join requests }
 */
routes.get('/teams/active/requests', authMiddleware, cacheMiddleware(), listTeamRequests)

/**
 * @swagger
 * /teams/active/requests/respond:
 *   post:
 *     summary: Accept or reject a join request (Admin only)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [requestId, action]
 *             properties:
 *               requestId: { type: string }
 *               action: { type: string, enum: [ACCEPT, REJECT] }
 *     responses:
 *       200: { description: Request processed }
 */
routes.post('/teams/active/requests/respond', authMiddleware, adminMiddleware, respondToRequest)

/**
 * @swagger
 * /teams/active/members:
 *   get:
 *     summary: List all members of the active team
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of team members }
 */
routes.get('/teams/active/members', authMiddleware, cacheMiddleware(), listTeamMembers)

/**
 * @swagger
 * /teams/active/members/{userId}:
 *   patch:
 *     summary: Update a member's role (Admin only)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role: { type: string, enum: [OWNER, ADMIN, MEMBER] }
 *     responses:
 *       200: { description: Role updated }
 */
routes.patch('/teams/active/members/:userId', authMiddleware, adminMiddleware, updateMemberRole)

/**
 * @swagger
 * /teams/active/members/{userId}:
 *   delete:
 *     summary: Remove a member from the team (Admin only)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Member removed }
 */
routes.delete('/teams/active/members/:userId', authMiddleware, adminMiddleware, removeMember)

routes.get('/health', (req: Request, res: Response) => {
  return res.json({ ok: true })
})

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       201: { description: User created }
 */
routes.post('/auth/register', register)

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Successfully logged in }
 */
routes.post('/auth/login', login)

/**
 * @swagger
 * /auth/google:
 *   post:
 *     summary: Login with Google OAuth
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [idToken]
 *             properties:
 *               idToken: { type: string }
 *     responses:
 *       200: { description: Successfully logged in }
 */
routes.post('/auth/google', googleLogin)

routes.get('/me', authMiddleware, async (req: Request, res: Response) => {
  const { userId } = req.auth!
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      teams: {
        include: {
          team: {
            select: { id: true, name: true, slug: true, isActive: true, primaryColor: true, secondaryColor: true }
          }
        }
      },
      joinRequests: {
        where: { status: 'PENDING' },
        include: { team: true }
      }
    }
  })
  
  if (!user) return res.status(404).json({ error: 'USER_NOT_FOUND' })

  if (req.auth?.teamId) {
    prisma.userTeam.update({
      where: { userId_teamId: { userId, teamId: req.auth.teamId } },
      data: { lastAccessedAt: new Date() }
    }).catch(() => {})
  }
  
  const mappedTeams = user.teams.map((ut: any) => ({
    id: ut.team.id,
    name: ut.team.name,
    slug: ut.team.slug,
    role: ut.role,
    isActive: ut.team.isActive,
    primaryColor: ut.team.primaryColor,
    secondaryColor: ut.team.secondaryColor,
  }))

  const payload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    isManager: user.isManager,
    teams: mappedTeams,
    pendingRequest: user.joinRequests.length > 0 ? {
      teamId: user.joinRequests[0].teamId,
      teamName: user.joinRequests[0].team.name,
    } : null,
  }
  
  return res.json({ auth: payload })
})

// Players
/**
 * @swagger
 * /players:
 *   get:
 *     summary: List all players
 *     tags: [Players]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: seasonId
 *         schema: { type: string }
 *         description: Filter players by season
 *     responses:
 *       200: { description: List of players }
 */
routes.get('/players', authMiddleware, cacheMiddleware(), listPlayers)
routes.get('/players/:id/photo', photoCacheMiddleware(), getPlayerPhoto)

/**
 * @swagger
 * /players/{id}/stats:
 *   get:
 *     summary: Get statistics for a specific player
 *     tags: [Players]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Player statistics }
 */
routes.get('/players/:id/stats', authMiddleware, cacheMiddleware(), getPlayerStats)
routes.get('/players/:id/goal-matches', authMiddleware, cacheMiddleware(), getPlayerGoalMatches)
routes.get('/players/:id/assist-matches', authMiddleware, cacheMiddleware(), require('./modules/players/players.controller').getPlayerAssistMatches)
routes.get(
  '/players/:id/presence-matches',
  authMiddleware,
  cacheMiddleware(),
  getPlayerPresenceMatches,
)

/**
 * @swagger
 * /players:
 *   post:
 *     summary: Create a new player (Admin only)
 *     tags: [Players]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               nickname: { type: string }
 *               photo: { type: string }
 *     responses:
 *       201: { description: Player created }
 */
routes.post('/players', authMiddleware, adminMiddleware, createPlayer)

/**
 * @swagger
 * /players/{id}:
 *   patch:
 *     summary: Update player details (Admin only)
 *     tags: [Players]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               nickname: { type: string }
 *               photo: { type: string }
 *     responses:
 *       200: { description: Player updated }
 */
routes.patch('/players/:id', authMiddleware, adminMiddleware, updatePlayer)

/**
 * @swagger
 * /players/{id}:
 *   delete:
 *     summary: Delete a player (Admin only)
 *     tags: [Players]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Player deleted }
 */
routes.delete('/players/:id', authMiddleware, adminMiddleware, deletePlayer)

// Matches
/**
 * @swagger
 * /matches:
 *   get:
 *     summary: List matches for the team
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: seasonId
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of matches }
 */
routes.get('/matches', authMiddleware, cacheMiddleware(), listMatches)

/**
 * @swagger
 * /matches/{id}:
 *   get:
 *     summary: Get details of a specific match
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Match details }
 */
routes.get('/matches/:id', authMiddleware, cacheMiddleware(), getMatchById)

/**
 * @swagger
 * /matches:
 *   post:
 *     summary: Create a new match (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [date, opponent, location]
 *             properties:
 *               date: { type: string, format: date-time }
 *               opponent: { type: string }
 *               location: { type: string }
 *     responses:
 *       201: { description: Match created }
 */
routes.post('/matches', authMiddleware, adminMiddleware, createMatch)

/**
 * @swagger
 * /matches/{id}:
 *   patch:
 *     summary: Update match details (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Match updated }
 */
routes.patch('/matches/:id', authMiddleware, adminMiddleware, updateMatch)

/**
 * @swagger
 * /matches/{id}:
 *   delete:
 *     summary: Delete a match (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Match deleted }
 */
routes.delete('/matches/:id', authMiddleware, adminMiddleware, deleteMatch)

// Presences
/**
 * @swagger
 * /matches/{id}/presences:
 *   get:
 *     summary: List presences for a specific match
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of presences }
 */
routes.get('/matches/:id/presences', authMiddleware, cacheMiddleware(), listMatchPresences)

/**
 * @swagger
 * /matches/{id}/presences:
 *   post:
 *     summary: Update/Upsert presences for a match (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               presences:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     playerId: { type: string }
 *                     present: { type: boolean }
 *     responses:
 *       200: { description: Presences updated }
 */
routes.post('/matches/:id/presences', authMiddleware, adminMiddleware, upsertMatchPresences)

// Goals
/**
 * @swagger
 * /matches/{id}/goals:
 *   get:
 *     summary: List goals for a specific match
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of goals }
 */
routes.get('/matches/:id/goals', authMiddleware, cacheMiddleware(), listMatchGoals)

/**
 * @swagger
 * /matches/{id}/goals:
 *   post:
 *     summary: Record goals for a match (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               playerId: { type: string }
 *               goals:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     minute: { type: integer }
 *                     ownGoal: { type: boolean }
 *     responses:
 *       201: { description: Goals recorded }
 */
routes.post('/matches/:id/goals', authMiddleware, adminMiddleware, createMatchGoal)

/**
 * @swagger
 * /goals/{id}:
 *   delete:
 *     summary: Delete a specific goal (Admin only)
 *     tags: [Matches]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Goal deleted }
 */
routes.delete('/goals/:id', authMiddleware, adminMiddleware, deleteGoal)
routes.patch('/goals/:id', authMiddleware, adminMiddleware, require('./modules/goals/goals.controller').updateGoal)

// Finance (admin only + habilitado pelo MASTER; sem cache)
const financeGuard = [authMiddleware, adminMiddleware, financeMiddleware]
routes.get('/finance/summary', ...financeGuard, getFinanceSummary)
routes.get('/finance/contributions', ...financeGuard, getContributionsRanking)
routes.get('/finance/contributions/:playerId', ...financeGuard, getPlayerContributions)
routes.get('/finance/transactions', ...financeGuard, listTransactions)
routes.post('/finance/transactions', ...financeGuard, createTransaction)
routes.patch('/finance/transactions/:id', ...financeGuard, updateTransaction)
routes.delete('/finance/transactions/:id', ...financeGuard, deleteTransaction)
routes.get('/matches/:id/finance', ...financeGuard, getMatchFinance)
routes.put('/matches/:id/finance/player-payments', ...financeGuard, upsertMatchPlayerPayments)

// Lineup
routes.get('/matches/:id/lineup', authMiddleware, getMatchLineup)
routes.put('/matches/:id/lineup', authMiddleware, adminMiddleware, saveMatchLineup)

// Seasons
/**
 * @swagger
 * /seasons:
 *   get:
 *     summary: List all seasons for the team
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of seasons }
 */
routes.get('/seasons', authMiddleware, cacheMiddleware(), listSeasons)

/**
 * @swagger
 * /seasons/active:
 *   get:
 *     summary: Get details of the currently active season
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Active season details }
 */
routes.get('/seasons/active', authMiddleware, cacheMiddleware(), getActiveSeason)

/**
 * @swagger
 * /seasons:
 *   post:
 *     summary: Create a new season (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [year, name]
 *             properties:
 *               year: { type: integer }
 *               name: { type: string }
 *               isActive: { type: boolean }
 *     responses:
 *       201: { description: Season created }
 */
routes.post('/seasons', authMiddleware, adminMiddleware, createSeason)

/**
 * @swagger
 * /seasons/{id}:
 *   patch:
 *     summary: Update season details (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Season updated }
 */
routes.patch('/seasons/:id', authMiddleware, adminMiddleware, updateSeason)

/**
 * @swagger
 * /seasons/{id}/activate:
 *   post:
 *     summary: Set a season as active (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Season activated }
 */
routes.post('/seasons/:id/activate', authMiddleware, adminMiddleware, activateSeason)

/**
 * @swagger
 * /seasons/{id}:
 *   delete:
 *     summary: Delete a season (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Season deleted }
 */
routes.delete('/seasons/:id', authMiddleware, adminMiddleware, deleteSeason)

// Season Players
/**
 * @swagger
 * /seasons/{id}/players:
 *   get:
 *     summary: List players in a specific season
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of season players }
 */
routes.get('/seasons/:id/players', authMiddleware, cacheMiddleware(), listSeasonPlayers)

/**
 * @swagger
 * /seasons/{id}/players:
 *   post:
 *     summary: Add a player to a season (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [playerId]
 *             properties:
 *               playerId: { type: string }
 *     responses:
 *       201: { description: Player added to season }
 */
routes.post('/seasons/:id/players', authMiddleware, adminMiddleware, addSeasonPlayer)

/**
 * @swagger
 * /seasons/{id}/players:
 *   put:
 *     summary: Replace all players in a season (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [playerIds]
 *             properties:
 *               playerIds:
 *                 type: array
 *                 items: { type: string }
 *     responses:
 *       200: { description: Players replaced }
 */
routes.put('/seasons/:id/players', authMiddleware, adminMiddleware, replaceSeasonPlayers)

/**
 * @swagger
 * /seasons/{id}/players/{playerId}:
 *   delete:
 *     summary: Remove a player from a season (Admin only)
 *     tags: [Seasons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: playerId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Player removed from season }
 */
routes.delete('/seasons/:id/players/:playerId', authMiddleware, adminMiddleware, removeSeasonPlayer)

import { publicMiddleware } from './middlewares/public'
import { 
  getDashboardStats, 
  getDashboardSummary, 
  getDashboardLastMatches, 
  getDashboardTopScorers, 
  getDashboardTopAssistants,
  getDashboardAttendance 
} from './modules/dashboard/dashboard.controller'

// Public routes (auth faked via publicMiddleware)
routes.get('/public/:slug/team', publicMiddleware, cacheMiddleware(), getTeam)
routes.get('/public/:slug/dashboard', publicMiddleware, cacheMiddleware(), getDashboardStats)
routes.get('/public/:slug/dashboard/summary', publicMiddleware, cacheMiddleware(), getDashboardSummary)
routes.get('/public/:slug/dashboard/last-matches', publicMiddleware, cacheMiddleware(), getDashboardLastMatches)
routes.get('/public/:slug/dashboard/top-scorers', publicMiddleware, cacheMiddleware(), getDashboardTopScorers)
routes.get('/public/:slug/dashboard/top-assistants', publicMiddleware, cacheMiddleware(), getDashboardTopAssistants)
routes.get('/public/:slug/dashboard/attendance', publicMiddleware, cacheMiddleware(), getDashboardAttendance)
routes.get('/public/:slug/seasons', publicMiddleware, cacheMiddleware(), listSeasons)
routes.get('/public/:slug/matches', publicMiddleware, cacheMiddleware(), listMatches)
routes.get('/public/:slug/matches/:id', publicMiddleware, cacheMiddleware(), getMatchById)
routes.get('/public/:slug/matches/:id/goals', publicMiddleware, cacheMiddleware(), listMatchGoals)
routes.get('/public/:slug/matches/:id/presences', publicMiddleware, cacheMiddleware(), listMatchPresences)
routes.get('/public/:slug/matches/:id/lineup', publicMiddleware, cacheMiddleware(), getMatchLineup)
routes.get('/public/:slug/players', publicMiddleware, cacheMiddleware(), listPlayers)
routes.get('/public/:slug/stats', publicMiddleware, cacheMiddleware(), getTeamStats)



