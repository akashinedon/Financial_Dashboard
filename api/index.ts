import express, { Request, Response } from 'express';
import api from '../src/backend/api/index.js';
import { ApiResponse } from '../src/backend/types/index.js';

const getToken = (req: Request): string => {
	return (req.headers.authorization as string) || '';
};

const errorStatusFromCode = (code?: string): number => {
	switch (code) {
		case 'UNAUTHORIZED':
		case 'INVALID_CREDENTIALS':
		case 'SESSION_EXPIRED':
			return 401;
		case 'FORBIDDEN':
			return 403;
		case 'NOT_FOUND':
			return 404;
		case 'ALREADY_EXISTS':
			return 409;
		case 'VALIDATION_ERROR':
		case 'INVALID_INPUT':
			return 400;
		default:
			return 500;
	}
};

const sendApiResponse = <T>(res: Response, result: ApiResponse<T>, successStatus = 200) => {
	if (result.success) {
		return res.status(successStatus).json(result);
	}
	const status = errorStatusFromCode(result.error?.code);
	return res.status(status).json(result);
};

export const createApp = () => {
	const app = express();
	app.use(express.json());

	// Minimal CORS to allow the frontend to call the API from any origin
	app.use((req, res, next) => {
		res.header('Access-Control-Allow-Origin', '*');
		res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
		res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
		if (req.method === 'OPTIONS') {
			return res.status(204).end();
		}
		next();
	});

	// Gracefully handle malformed JSON bodies
	app.use((err: unknown, _req: Request, res: Response, next: () => void) => {
		if (err instanceof SyntaxError) {
			return res.status(400).json({
				success: false,
				error: { code: 'INVALID_INPUT', message: 'Invalid JSON payload' }
			});
		}
		return next();
	});

	app.get(['/health', '/api/health'], (_req, res) => {
		res.json({ status: 'ok' });
	});

	// Root helper to avoid 404 when probing the base URL
	app.get('/', (_req, res) => {
		res.json({ status: 'ok', message: 'API is running' });
	});

	// Auth routes
	app.post('/api/auth/login', async (req, res) => {
		const { email, password } = req.body || {};
		const result = await api.auth.login(email, password);
		sendApiResponse(res, result);
	});

	app.post('/api/auth/logout', async (req, res) => {
		const token = getToken(req) || req.body?.token || '';
		const result = await api.auth.logout(token);
		sendApiResponse(res, result);
	});

	app.get('/api/auth/me', async (req, res) => {
		const token = getToken(req);
		const result = await api.auth.getCurrentUser(token);
		sendApiResponse(res, result);
	});

	app.post('/api/auth/refresh', async (req, res) => {
		const token = getToken(req) || req.body?.token || '';
		const result = await api.auth.refreshSession(token);
		sendApiResponse(res, result);
	});

	// User routes
	app.get('/api/users', async (req, res) => {
		const token = getToken(req);
		const page = req.query.page ? Number(req.query.page) : undefined;
		const limit = req.query.limit ? Number(req.query.limit) : undefined;
		const result = await api.users.list(token, page, limit);
		sendApiResponse(res, result);
	});

	app.get('/api/users/:id', async (req, res) => {
		const token = getToken(req);
		const result = await api.users.getById(token, req.params.id);
		sendApiResponse(res, result);
	});

	app.post('/api/users', async (req, res) => {
		const token = getToken(req);
		const result = await api.users.create(token, req.body);
		sendApiResponse(res, result, 201);
	});

	app.put('/api/users/:id', async (req, res) => {
		const token = getToken(req);
		const result = await api.users.update(token, req.params.id, req.body);
		sendApiResponse(res, result);
	});

	app.delete('/api/users/:id', async (req, res) => {
		const token = getToken(req);
		const result = await api.users.delete(token, req.params.id);
		sendApiResponse(res, result, 204);
	});

	app.patch('/api/users/:id/status', async (req, res) => {
		const token = getToken(req);
		const result = await api.users.changeStatus(token, req.params.id, req.body?.status);
		sendApiResponse(res, result);
	});

	app.get('/api/users/search', async (req, res) => {
		const token = getToken(req);
		const query = (req.query.q as string) || '';
		const result = await api.users.search(token, query);
		sendApiResponse(res, result);
	});

	// Record routes
	app.get('/api/records', async (req, res) => {
		const token = getToken(req);
		const filters = {
			type: req.query.type as string | undefined,
			category: req.query.category as string | undefined,
			startDate: req.query.startDate as string | undefined,
			endDate: req.query.endDate as string | undefined,
			minAmount: req.query.minAmount ? Number(req.query.minAmount) : undefined,
			maxAmount: req.query.maxAmount ? Number(req.query.maxAmount) : undefined,
			search: req.query.search as string | undefined
		};
		const pagination = {
			page: req.query.page ? Number(req.query.page) : undefined,
			limit: req.query.limit ? Number(req.query.limit) : undefined
		};
		const result = await api.records.list(token, filters, pagination);
		sendApiResponse(res, result);
	});

	app.get('/api/records/:id', async (req, res) => {
		const token = getToken(req);
		const result = await api.records.getById(token, req.params.id);
		sendApiResponse(res, result);
	});

	app.post('/api/records', async (req, res) => {
		const token = getToken(req);
		const result = await api.records.create(token, req.body);
		sendApiResponse(res, result, 201);
	});

	app.put('/api/records/:id', async (req, res) => {
		const token = getToken(req);
		const result = await api.records.update(token, req.params.id, req.body);
		sendApiResponse(res, result);
	});

	app.delete('/api/records/:id', async (req, res) => {
		const token = getToken(req);
		const hardDelete = req.query.hard === 'true';
		const result = await api.records.delete(token, req.params.id, hardDelete);
		sendApiResponse(res, result, 204);
	});

	app.post('/api/records/:id/restore', async (req, res) => {
		const token = getToken(req);
		const result = await api.records.restore(token, req.params.id);
		sendApiResponse(res, result);
	});

	app.post('/api/records/bulk', async (req, res) => {
		const token = getToken(req);
		const result = await api.records.bulkCreate(token, req.body || []);
		sendApiResponse(res, result, 201);
	});

	// Dashboard routes
	app.get('/api/dashboard/summary', async (req, res) => {
		const token = getToken(req);
		const dateRange = {
			startDate: req.query.startDate as string | undefined,
			endDate: req.query.endDate as string | undefined
		};
		const result = await api.dashboard.getSummary(token, dateRange);
		sendApiResponse(res, result);
	});

	app.get('/api/dashboard/income', async (req, res) => {
		const token = getToken(req);
		const result = await api.dashboard.getIncomeSummary(token);
		sendApiResponse(res, result);
	});

	app.get('/api/dashboard/expenses', async (req, res) => {
		const token = getToken(req);
		const result = await api.dashboard.getExpenseSummary(token);
		sendApiResponse(res, result);
	});

	app.get('/api/dashboard/balance-history', async (req, res) => {
		const token = getToken(req);
		const days = req.query.days ? Number(req.query.days) : undefined;
		const result = await api.dashboard.getBalanceHistory(token, days);
		sendApiResponse(res, result);
	});

	app.get('/api/dashboard/insights', async (req, res) => {
		const token = getToken(req);
		const result = await api.dashboard.getInsights(token);
		sendApiResponse(res, result);
	});

	app.get('/api/dashboard/comparison', async (req, res) => {
		const token = getToken(req);
		const days = req.query.days ? Number(req.query.days) : undefined;
		const result = await api.dashboard.getPeriodComparison(token, days);
		sendApiResponse(res, result);
	});

	// System utility
	app.post('/api/system/reset', (_req, res) => {
		const result = api.system.resetDatabase();
		res.json(result);
	});

	// 404 handler
	app.use((_req, res) => {
		res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
	});

	return app;
};

// Vercel Node function entrypoint exporting the Express app
const appInstance = createApp();
export default appInstance;

// Local dev support
if (import.meta.url === `file://${process.argv[1]}`) {
	const port = Number(process.env.PORT) || 4000;
	appInstance.listen(port, () => {
		console.log(`API server running on http://localhost:${port}`);
	});
}
