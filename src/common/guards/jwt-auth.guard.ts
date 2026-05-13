import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard - Protects routes that require a valid JWT token.
 * Usage: @UseGuards(JwtAuthGuard) on any controller or route.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
