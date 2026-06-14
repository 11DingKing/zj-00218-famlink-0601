import { initTables, run } from '../db';
import { hashPassword } from '../services/authService';
import dayjs from 'dayjs';

async function initData() {
  console.log('开始初始化数据...');
  await initTables();

  const password = await hashPassword('123456');

  await run('DELETE FROM commute_records');
  await run('DELETE FROM leave_requests');
  await run('DELETE FROM notifications');
  await run('DELETE FROM bus_locations');
  await run('DELETE FROM child_routes');
  await run('DELETE FROM children');
  await run('DELETE FROM classes');
  await run('DELETE FROM buses');
  await run('DELETE FROM routes');
  await run('DELETE FROM teachers');
  await run('DELETE FROM parents');
  await run('DELETE FROM dispatchers');
  await run('DELETE FROM users');
  await run('DELETE FROM schools');

  const schools = [
    { name: '阳光小学', address: '杭州市西湖区文三路100号' },
    { name: '彩虹中学', address: '杭州市滨江区江南大道200号' },
    { name: '星河实验学校', address: '杭州市余杭区文一西路300号' }
  ];
  const schoolIds: number[] = [];
  for (const s of schools) {
    const id = await run('INSERT INTO schools (name, address) VALUES (?, ?)', [s.name, s.address]);
    schoolIds.push(id);
  }
  console.log(`已创建 ${schoolIds.length} 所学校`);

  const dispatcherUserId = await run(
    'INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)',
    ['dispatcher', password, 'dispatcher', '张调度', '13800000000']
  );
  await run('INSERT INTO dispatchers (user_id) VALUES (?)', [dispatcherUserId]);
  console.log('已创建调度员账号: dispatcher / 123456');

  const teachers = [
    {
      username: 'teacher1',
      name: '李老师',
      phone: '13800000001',
      schoolIdx: 0,
      className: '一年级(1)班'
    },
    {
      username: 'teacher2',
      name: '王老师',
      phone: '13800000002',
      schoolIdx: 0,
      className: '二年级(3)班'
    },
    {
      username: 'teacher3',
      name: '赵老师',
      phone: '13800000003',
      schoolIdx: 1,
      className: '七年级(2)班'
    },
    {
      username: 'teacher4',
      name: '陈老师',
      phone: '13800000004',
      schoolIdx: 2,
      className: '三年级(1)班'
    }
  ];

  const classIds: number[] = [];
  for (const t of teachers) {
    const userId = await run(
      'INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)',
      [t.username, password, 'teacher', t.name, t.phone]
    );
    const teacherId = await run('INSERT INTO teachers (user_id, school_id) VALUES (?, ?)', [
      userId,
      schoolIds[t.schoolIdx]
    ]);
    const classId = await run(
      'INSERT INTO classes (name, school_id, teacher_id) VALUES (?, ?, ?)',
      [t.className, schoolIds[t.schoolIdx], teacherId]
    );
    classIds.push(classId);
    console.log(`已创建教师账号: ${t.username} / 123456, 班级: ${t.className}`);
  }

  const routes = [
    { name: '1号线', schoolIdx: 0, description: '城西方向，途经文一西路、古墩路' },
    { name: '2号线', schoolIdx: 0, description: '城北方向，途经莫干山路、石祥路' },
    { name: '3号线', schoolIdx: 1, description: '滨江方向，途经江南大道、江虹路' },
    { name: '4号线', schoolIdx: 1, description: '城南方向，途经复兴路、之江路' },
    { name: '5号线', schoolIdx: 2, description: '余杭方向，途经文一西路、余杭塘路' },
    { name: '6号线', schoolIdx: 2, description: '未来科技城方向，途经高教路、五常大道' }
  ];
  const routeIds: number[] = [];
  for (const r of routes) {
    const id = await run('INSERT INTO routes (name, school_id, description) VALUES (?, ?, ?)', [
      r.name,
      schoolIds[r.schoolIdx],
      r.description
    ]);
    routeIds.push(id);
  }
  console.log(`已创建 ${routeIds.length} 条线路`);

  const buses = [
    { plate_no: '浙A·12345', routeIdx: 0, driver_name: '刘师傅', driver_phone: '13900000001' },
    { plate_no: '浙A·12346', routeIdx: 1, driver_name: '周师傅', driver_phone: '13900000002' },
    { plate_no: '浙A·12347', routeIdx: 2, driver_name: '吴师傅', driver_phone: '13900000003' },
    { plate_no: '浙A·12348', routeIdx: 3, driver_name: '郑师傅', driver_phone: '13900000004' },
    { plate_no: '浙A·12349', routeIdx: 4, driver_name: '孙师傅', driver_phone: '13900000005' },
    { plate_no: '浙A·12350', routeIdx: 5, driver_name: '马师傅', driver_phone: '13900000006' }
  ];
  const busIds: number[] = [];
  for (const b of buses) {
    const id = await run(
      'INSERT INTO buses (plate_no, route_id, driver_name, driver_phone, capacity) VALUES (?, ?, ?, ?, ?)',
      [b.plate_no, routeIds[b.routeIdx], b.driver_name, b.driver_phone, 45]
    );
    busIds.push(id);
  }
  console.log(`已创建 ${busIds.length} 辆车`);

  const firstNames = [
    '明',
    '华',
    '芳',
    '静',
    '强',
    '磊',
    '洋',
    '敏',
    '杰',
    '婷',
    '伟',
    '丽',
    '军',
    '燕',
    '勇'
  ];
  const surnames = ['王', '李', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周'];

  function randomName() {
    const surname = surnames[Math.floor(Math.random() * surnames.length)];
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    return surname + firstName;
  }

  const parentData = [
    {
      username: 'parent1',
      name: '张爸爸',
      phone: '13700000001',
      children: [
        { name: '张小明', gender: 'male' as const, classIdx: 0, routeIdx: 0 },
        { name: '张小红', gender: 'female' as const, classIdx: 2, routeIdx: 2 }
      ]
    },
    {
      username: 'parent2',
      name: '李妈妈',
      phone: '13700000002',
      children: [{ name: '李华', gender: 'male' as const, classIdx: 0, routeIdx: 0 }]
    },
    {
      username: 'parent3',
      name: '王爸爸',
      phone: '13700000003',
      children: [
        { name: '王芳', gender: 'female' as const, classIdx: 1, routeIdx: 1 },
        { name: '王磊', gender: 'male' as const, classIdx: 3, routeIdx: 5 }
      ]
    },
    {
      username: 'parent4',
      name: '陈妈妈',
      phone: '13700000004',
      children: [{ name: '陈静', gender: 'female' as const, classIdx: 0, routeIdx: 0 }]
    },
    {
      username: 'parent5',
      name: '刘爸爸',
      phone: '13700000005',
      children: [{ name: '刘强', gender: 'male' as const, classIdx: 2, routeIdx: 2 }]
    },
    {
      username: 'parent6',
      name: '赵妈妈',
      phone: '13700000006',
      children: [{ name: '赵洋', gender: 'male' as const, classIdx: 1, routeIdx: 1 }]
    },
    {
      username: 'parent7',
      name: '黄爸爸',
      phone: '13700000007',
      children: [
        { name: '黄敏', gender: 'female' as const, classIdx: 3, routeIdx: 4 },
        { name: '黄杰', gender: 'male' as const, classIdx: 3, routeIdx: 4 }
      ]
    },
    {
      username: 'parent8',
      name: '周妈妈',
      phone: '13700000008',
      children: [{ name: '周婷', gender: 'female' as const, classIdx: 2, routeIdx: 3 }]
    }
  ];

  const childIds: number[] = [];
  for (const pd of parentData) {
    const userId = await run(
      'INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)',
      [pd.username, password, 'parent', pd.name, pd.phone]
    );
    const parentId = await run('INSERT INTO parents (user_id) VALUES (?)', [userId]);
    console.log(`已创建家长账号: ${pd.username} / 123456`);

    for (const child of pd.children) {
      const schoolIdx = routes[child.routeIdx].schoolIdx;
      const classId = classIds[child.classIdx];
      const studentNo = `S${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const birthDate = dayjs()
        .subtract(8 + Math.floor(Math.random() * 5), 'year')
        .format('YYYY-MM-DD');

      const childId = await run(
        `INSERT INTO children (name, gender, birth_date, parent_id, school_id, class_id, student_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [child.name, child.gender, birthDate, parentId, schoolIds[schoolIdx], classId, studentNo]
      );
      childIds.push(childId);

      await run('INSERT INTO child_routes (child_id, route_id, trip_type) VALUES (?, ?, ?)', [
        childId,
        routeIds[child.routeIdx],
        'morning'
      ]);
      await run('INSERT INTO child_routes (child_id, route_id, trip_type) VALUES (?, ?, ?)', [
        childId,
        routeIds[child.routeIdx],
        'evening'
      ]);
      console.log(`  - 孩子: ${child.name}, 线路: ${routes[child.routeIdx].name}`);
    }
  }

  const extraChildren = [
    { classIdx: 0, routeIdx: 0 },
    { classIdx: 0, routeIdx: 0 },
    { classIdx: 0, routeIdx: 1 },
    { classIdx: 1, routeIdx: 1 },
    { classIdx: 1, routeIdx: 1 },
    { classIdx: 1, routeIdx: 0 },
    { classIdx: 2, routeIdx: 2 },
    { classIdx: 2, routeIdx: 3 },
    { classIdx: 2, routeIdx: 2 },
    { classIdx: 3, routeIdx: 4 },
    { classIdx: 3, routeIdx: 5 },
    { classIdx: 3, routeIdx: 4 }
  ];

  for (let i = 0; i < extraChildren.length; i++) {
    const ec = extraChildren[i];
    const parentUsername = `parent${100 + i}`;
    const parentName = randomName() + '家长';
    const parentPhone = `13700${100000 + i}`;

    const userId = await run(
      'INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)',
      [parentUsername, password, 'parent', parentName, parentPhone]
    );
    const parentId = await run('INSERT INTO parents (user_id) VALUES (?)', [userId]);

    const childName = randomName();
    const gender = Math.random() > 0.5 ? 'male' : 'female';
    const schoolIdx = routes[ec.routeIdx].schoolIdx;
    const classId = classIds[ec.classIdx];
    const studentNo = `S${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const birthDate = dayjs()
      .subtract(8 + Math.floor(Math.random() * 5), 'year')
      .format('YYYY-MM-DD');

    const childId = await run(
      `INSERT INTO children (name, gender, birth_date, parent_id, school_id, class_id, student_no)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [childName, gender, birthDate, parentId, schoolIds[schoolIdx], classId, studentNo]
    );
    childIds.push(childId);

    await run('INSERT INTO child_routes (child_id, route_id, trip_type) VALUES (?, ?, ?)', [
      childId,
      routeIds[ec.routeIdx],
      'morning'
    ]);
    await run('INSERT INTO child_routes (child_id, route_id, trip_type) VALUES (?, ?, ?)', [
      childId,
      routeIds[ec.routeIdx],
      'evening'
    ]);
  }
  console.log(`已创建额外 ${extraChildren.length} 个学生`);

  const statusesMorning = ['pending', 'on_bus', 'arrived', 'leave', 'absent'] as const;
  const statusesEvening = [
    'pending',
    'left_school',
    'on_return',
    'returned_home',
    'leave',
    'absent'
  ] as const;

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = dayjs().subtract(dayOffset, 'day').format('YYYY-MM-DD');
    if (dayjs(date).day() === 0 || dayjs(date).day() === 6) continue;

    for (let i = 0; i < childIds.length; i++) {
      const childId = childIds[i];
      const childRoutes = await run;

      const childRoute = await import('../db').then((m) =>
        m.get<any>('SELECT * FROM child_routes WHERE child_id = ? AND trip_type = ?', [
          childId,
          'morning'
        ])
      );
      if (!childRoute) continue;

      const bus = await import('../db').then((m) =>
        m.get<any>('SELECT id FROM buses WHERE route_id = ? LIMIT 1', [childRoute.route_id])
      );
      if (!bus) continue;

      const rand = Math.random();
      let morningStatus: (typeof statusesMorning)[number];
      let eveningStatus: (typeof statusesEvening)[number];

      if (dayOffset === 0) {
        if (i % 7 === 0) {
          morningStatus = 'leave';
          eveningStatus = 'leave';
        } else if (i % 11 === 0) {
          morningStatus = 'absent';
          eveningStatus = 'absent';
        } else if (rand < 0.3) {
          morningStatus = 'arrived';
          eveningStatus = 'pending';
        } else if (rand < 0.6) {
          morningStatus = 'on_bus';
          eveningStatus = 'pending';
        } else {
          morningStatus = 'pending';
          eveningStatus = 'pending';
        }
      } else {
        if (i % 7 === 0) {
          morningStatus = 'leave';
          eveningStatus = 'leave';
        } else if (i % 11 === 0) {
          morningStatus = 'absent';
          eveningStatus = 'absent';
        } else {
          morningStatus = 'arrived';
          eveningStatus = 'returned_home';
        }
      }

      const baseTime = dayjs(date).hour(7).minute(30);
      const boardTime =
        morningStatus === 'arrived' || morningStatus === 'on_bus'
          ? baseTime.add(Math.floor(Math.random() * 30), 'minute').format('YYYY-MM-DD HH:mm:ss')
          : null;
      const arriveTime =
        morningStatus === 'arrived'
          ? baseTime
              .add(45 + Math.floor(Math.random() * 30), 'minute')
              .format('YYYY-MM-DD HH:mm:ss')
          : null;
      const eveningStatusAny = eveningStatus as string;
      const leaveTime =
        eveningStatusAny === 'on_return' || eveningStatusAny === 'returned_home'
          ? dayjs(date)
              .hour(16)
              .minute(30)
              .add(Math.floor(Math.random() * 30), 'minute')
              .format('YYYY-MM-DD HH:mm:ss')
          : null;
      const returnHomeTime =
        eveningStatusAny === 'returned_home'
          ? dayjs(date)
              .hour(17)
              .minute(30)
              .add(Math.floor(Math.random() * 30), 'minute')
              .format('YYYY-MM-DD HH:mm:ss')
          : null;

      await run(
        `INSERT INTO commute_records (child_id, route_id, bus_id, trip_type, status, date, board_time, arrive_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          childId,
          childRoute.route_id,
          bus.id,
          'morning',
          morningStatus,
          date,
          boardTime,
          arriveTime
        ]
      );

      await run(
        `INSERT INTO commute_records (child_id, route_id, bus_id, trip_type, status, date, leave_time, return_home_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          childId,
          childRoute.route_id,
          bus.id,
          'evening',
          eveningStatus,
          date,
          leaveTime,
          returnHomeTime
        ]
      );
    }
    console.log(`已生成 ${date} 的通勤记录`);
  }

  const leaveChildIds = childIds.filter((_, i) => i % 7 === 0).slice(0, 3);
  const leaveReasons = ['感冒发烧，需要在家休息', '家里有事，请假一天', '去医院复查'];
  for (let i = 0; i < leaveChildIds.length; i++) {
    const childId = leaveChildIds[i];
    const child = await import('../db').then((m) =>
      m.get<any>('SELECT * FROM children WHERE id = ?', [childId])
    );
    if (!child) continue;

    const date = dayjs()
      .subtract(i % 3, 'day')
      .format('YYYY-MM-DD');
    await run(
      `INSERT INTO leave_requests (child_id, parent_id, date, reason, trip_type, status)
       VALUES (?, ?, ?, ?, ?, 'approved')`,
      [childId, child.parent_id, date, leaveReasons[i], 'all']
    );
  }
  console.log('已创建请假记录');

  const notifications = [
    {
      title: '【紧急通知】1号线因道路施工晚点30分钟',
      content: '各位家长您好，因文一路道路施工，1号线预计晚点30分钟，请合理安排时间。',
      type: 'delay',
      routeIdx: [0]
    },
    {
      title: '【通知】阳光小学明日运动会停课通知',
      content: '因学校举办运动会，明日（6月12日）停课一天，请各位家长知悉。',
      type: 'suspension',
      schoolIdx: [0]
    },
    {
      title: '【温馨提示】2号线线路调整',
      content: '自下周一起，2号线将新增"古墩路萍水路口"站点，请各位家长留意。',
      type: 'route_change',
      routeIdx: [1]
    },
    {
      title: '【安全提示】雨天乘车注意事项',
      content: '近日多雨，请提醒孩子带好雨具，上下车注意安全，有序排队。',
      type: 'general',
      routeIdx: [0, 1, 2, 3, 4, 5]
    }
  ];

  for (const n of notifications) {
    await run(
      `INSERT INTO notifications (title, content, type, route_ids, school_ids, target_role, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        n.title,
        n.content,
        n.type,
        JSON.stringify(n.routeIdx?.map((i) => routeIds[i]) || []),
        JSON.stringify(n.schoolIdx?.map((i) => schoolIds[i]) || []),
        'parent',
        dispatcherUserId
      ]
    );
  }
  console.log('已创建通知记录');

  for (let i = 0; i < busIds.length; i++) {
    await run('INSERT INTO bus_locations (bus_id, latitude, longitude) VALUES (?, ?, ?)', [
      busIds[i],
      30.2741 + i * 0.01,
      120.1551 + i * 0.01
    ]);
  }
  console.log('已初始化车辆位置');

  console.log('\n===== 初始化完成 =====');
  console.log('\n测试账号:');
  console.log('  调度员: dispatcher / 123456');
  console.log('  教师: teacher1 ~ teacher4 / 123456');
  console.log('  家长: parent1 ~ parent8 / 123456 (其他家长 parent100+ 也可用)');
  console.log('\n功能说明:');
  console.log('  - 家长可查看孩子乘车信息、请假、看车辆位置');
  console.log('  - 老师可确认到校、登记缺勤');
  console.log('  - 调度员可发通知、看系统汇总');
}

initData().catch((err) => {
  console.error('初始化失败:', err);
  process.exit(1);
});
