import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createSeed, Database } from './seed';

/**
 * Almacén JSON en disco. Suficiente para la demo; la interfaz (db.data + db.save())
 * está pensada para sustituirse por repositorios Postgres/TypeORM sin tocar los servicios.
 */
@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DbService.name);
  private readonly file = resolve(process.env.DB_FILE ?? 'data/db.json');
  private timer?: NodeJS.Timeout;
  data!: Database;

  onModuleInit() {
    if (process.env.RESET_DB === '1' || !existsSync(this.file)) {
      this.data = createSeed();
      this.flush();
      this.logger.log(`Base de datos de demo generada en ${this.file}`);
    } else {
      this.data = JSON.parse(readFileSync(this.file, 'utf8')) as Database;
      this.logger.log(`Base de datos cargada (${this.data.patients.length} pacientes)`);
    }
  }

  onModuleDestroy() {
    if (this.timer) this.flush();
  }

  reset() {
    this.data = createSeed();
    this.flush();
  }

  /** Persistencia diferida para agrupar escrituras */
  save() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 150);
  }

  private flush() {
    this.timer = undefined;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    renameSync(tmp, this.file);
  }
}
