import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const bankId = searchParams.get('bankId') || 'AAA';

  try {
    const client = await pool.connect();
    
    // Fetch blood bank info
    const bankRes = await client.query('SELECT * FROM blood_bank WHERE blood_bank_id = $1', [bankId]);
    
    // Fetch inventory
    const inventoryRes = await client.query(`
      SELECT bloodtype, quantity 
      FROM blood_and_blood_bank 
      WHERE bloodbankid = $1
      ORDER BY bloodtype ASC
    `, [bankId]);

    client.release();

    if (bankRes.rows.length === 0) {
      return NextResponse.json({ error: 'Blood bank not found' }, { status: 404 });
    }

    return NextResponse.json({
      bank: bankRes.rows[0],
      inventory: inventoryRes.rows
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Check if it's a bulk update
    if (body.updates && Array.isArray(body.updates)) {
      const { bankId, updates } = body;
      if (!bankId) return NextResponse.json({ error: 'Missing bankId' }, { status: 400 });

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        
        for (const item of updates) {
          if (item.bloodtype && item.quantity !== undefined) {
            await client.query(`
              INSERT INTO blood_and_blood_bank (bloodbankid, bloodtype, quantity)
              VALUES ($1, $2, $3)
              ON CONFLICT (bloodtype, bloodbankid)
              DO UPDATE SET quantity = EXCLUDED.quantity
            `, [bankId, item.bloodtype, item.quantity]);
          }
        }
        
        await client.query('COMMIT');
        return NextResponse.json({ success: true });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    // Fallback for single update just in case
    const { bankId, bloodtype, quantity } = body;

    if (!bankId || !bloodtype || quantity === undefined) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    const client = await pool.connect();
    
    const res = await client.query(`
      INSERT INTO blood_and_blood_bank (bloodbankid, bloodtype, quantity)
      VALUES ($1, $2, $3)
      ON CONFLICT (bloodtype, bloodbankid)
      DO UPDATE SET quantity = EXCLUDED.quantity
      RETURNING *
    `, [bankId, bloodtype, quantity]);

    client.release();

    return NextResponse.json({
      success: true,
      updated: res.rows[0]
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}
