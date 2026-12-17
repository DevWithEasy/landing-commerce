<?php

declare(strict_types=1);

namespace App\Modules\Setup\Commands;

use App\Modules\Backup\Services\DatabaseDumpService;
use App\Modules\Installer\Services\SqlImportValidator;
use Database\Seeders\BangladeshGeographicSeeder;
use Database\Seeders\DemoLandingPageSeeder;
use Database\Seeders\PolicyPagesSeeder;
use Database\Seeders\ShippingAndPaymentMethodSeeder;
use Database\Seeders\ShippingZoneSeeder;
use Illuminate\Console\Command;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use PDO;
use RuntimeException;
use Throwable;

class CommerceGenerateStarterSqlCommand extends Command
{
    /** @var string */
    protected $signature = 'commerce:generate-starter-sql
                            {--host=127.0.0.1 : MySQL host}
                            {--port=3306 : MySQL port}
                            {--username=root : MySQL username}
                            {--password= : MySQL password}
                            {--output=database/schema/mysql-starter.sql : Output SQL file path}';

    /** @var string */
    protected $description = 'Generate an up-to-date MySQL/MariaDB starter schema dump from all migrations and baseline seeders';

    /** @var list<string> */
    protected const TRANSIENT_TABLES = [
        'users',
        'password_reset_tokens',
        'sessions',
        'cache',
        'cache_locks',
        'jobs',
        'job_batches',
        'failed_jobs',
        'personal_access_tokens',
    ];

    public function handle(SqlImportValidator $validator): int
    {
        $host = (string) ($this->option('host') ?: config('database.connections.mysql.host', '127.0.0.1'));
        $port = (int) ($this->option('port') ?: config('database.connections.mysql.port', 3306));
        $username = (string) ($this->option('username') ?: config('database.connections.mysql.username', 'root'));
        $password = $this->option('password') !== null
            ? (string) $this->option('password')
            : (string) config('database.connections.mysql.password', '');

        $outputArg = (string) $this->option('output');
        $outputPath = str_starts_with($outputArg, DIRECTORY_SEPARATOR) || preg_match('/^[A-Za-z]:/', $outputArg)
            ? $outputArg
            : base_path($outputArg);

        $tempDb = 'lc_starter_dump_'.bin2hex(random_bytes(4));
        $connectionName = 'mysql_starter_dump';

        $adminPdo = new PDO(
            "mysql:host={$host};port={$port};charset=utf8mb4",
            $username,
            $password,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );

        $previousDefaultConnection = DB::getDefaultConnection();

        try {
            $this->info("Creating temporary MySQL database [{$tempDb}]...");
            $adminPdo->exec("CREATE DATABASE `{$tempDb}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

            Config::set("database.connections.{$connectionName}", [
                'driver' => 'mysql',
                'host' => $host,
                'port' => $port,
                'database' => $tempDb,
                'username' => $username,
                'password' => $password,
                'charset' => 'utf8mb4',
                'collation' => 'utf8mb4_unicode_ci',
                'prefix' => '',
                'strict' => true,
            ]);

            DB::purge($connectionName);
            DB::setDefaultConnection($connectionName);

            $this->info('Running all migrations...');
            $exit = Artisan::call('migrate', [
                '--database' => $connectionName,
                '--force' => true,
            ]);

            if ($exit !== 0) {
                throw new RuntimeException('Migrations failed: '.Artisan::output());
            }

            $this->info('Running baseline seeders...');
            app(BangladeshGeographicSeeder::class)->run();
            app(ShippingZoneSeeder::class)->run();
            app(ShippingAndPaymentMethodSeeder::class)->run();
            app(PolicyPagesSeeder::class)->run();
            app(DemoLandingPageSeeder::class)->run();

            $this->info('Exporting clean SQL dump...');
            $conn = DB::connection($connectionName);
            $dumpService = new DatabaseDumpService($conn);
            $sql = $this->buildPortableMysqlDump($conn, $dumpService);

            $dir = dirname($outputPath);
            if (! is_dir($dir) && ! mkdir($dir, 0755, true) && ! is_dir($dir)) {
                throw new RuntimeException("Unable to create directory [{$dir}].");
            }

            if (file_put_contents($outputPath, $sql) === false) {
                throw new RuntimeException("Failed to write [{$outputPath}].");
            }

            $validation = $validator->validateAndExtract($outputPath, basename($outputPath));
            if (! $validation['valid']) {
                throw new RuntimeException('Generated SQL failed SqlImportValidator: '.implode(' ', $validation['errors']));
            }

            $tableCount = count($validation['tables_detected']);
            $statementCount = count($validation['statements']);
            $this->info("Success! Wrote {$outputPath} ({$tableCount} tables, {$statementCount} SQL statements).");

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        } finally {
            DB::setDefaultConnection($previousDefaultConnection);
            DB::purge($connectionName);
            try {
                $adminPdo->exec("DROP DATABASE IF EXISTS `{$tempDb}`");
            } catch (Throwable) {
                // Ignore cleanup failure
            }
        }
    }

    protected function buildPortableMysqlDump(
        ConnectionInterface $conn,
        DatabaseDumpService $dumpService
    ): string {
        $pdo = $conn->getPdo();
        $lines = [
            '-- Landing Commerce Starter Kit - Official MySQL/MariaDB Schema & Baseline Seed Dump',
            '-- Generated At: '.date('Y-m-d H:i:s'),
            '-- Compatible with MySQL 8.0+ / 8.4+ / MariaDB 10.5+',
            '',
            'SET FOREIGN_KEY_CHECKS = 0;',
            "SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';",
            '',
        ];

        $tables = $dumpService->getTables();
        sort($tables);

        foreach ($tables as $table) {
            $escapedTable = '`'.str_replace('`', '``', $table).'`';
            $createSql = $dumpService->getTableCreateSql($table);
            $createSql = str_replace(
                ['utf8mb4_0900_ai_ci', 'utf8mb4_0900_as_cs'],
                'utf8mb4_unicode_ci',
                $createSql
            );

            $lines[] = "-- Table structure for {$table}";
            $lines[] = "DROP TABLE IF EXISTS {$escapedTable};";
            $lines[] = $createSql;
            $lines[] = '';

            if (in_array($table, self::TRANSIENT_TABLES, true)) {
                continue;
            }

            $columns = null;
            $columnsHeader = null;
            $batch = [];

            foreach ($conn->table($table)->cursor() as $row) {
                $rowArray = (array) $row;
                if ($columns === null) {
                    $columns = array_keys($rowArray);
                    $escapedCols = array_map(
                        static fn (string $c): string => '`'.str_replace('`', '``', $c).'`',
                        $columns
                    );
                    $columnsHeader = implode(', ', $escapedCols);
                }

                $vals = [];
                foreach ($columns as $col) {
                    $val = $rowArray[$col] ?? null;
                    if ($val === null) {
                        $vals[] = 'NULL';
                    } elseif (is_int($val) || is_float($val)) {
                        $vals[] = (string) $val;
                    } elseif (is_bool($val)) {
                        $vals[] = $val ? '1' : '0';
                    } else {
                        $vals[] = $pdo->quote((string) $val);
                    }
                }

                $batch[] = '('.implode(', ', $vals).')';

                if (count($batch) >= 200) {
                    $lines[] = "INSERT INTO {$escapedTable} ({$columnsHeader}) VALUES\n".implode(",\n", $batch).';';
                    $batch = [];
                }
            }

            if ($batch !== [] && $columnsHeader !== null) {
                $lines[] = "INSERT INTO {$escapedTable} ({$columnsHeader}) VALUES\n".implode(",\n", $batch).';';
                $lines[] = '';
            }
        }

        $lines[] = 'SET FOREIGN_KEY_CHECKS = 1;';
        $lines[] = '';

        return implode("\n", $lines);
    }
}
