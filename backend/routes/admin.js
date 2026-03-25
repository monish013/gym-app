const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Membership = require('../models/Membership');
const Attendance = require('../models/Attendance');
const Message = require('../models/Message');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const verifiedUsers = await User.countDocuments({ role: 'user', isVerified: true });
    const activeMembers = await Membership.countDocuments({ status: 'active' });
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1);
    const month1 = new Date(today.getFullYear(), today.getMonth(), 1);
    const newToday = await User.countDocuments({ role:'user', createdAt:{$gte:today} });
    const newThisMonth = await User.countDocuments({ role:'user', createdAt:{$gte:month1} });
    const todayCheckins = await Attendance.countDocuments({ date:{$gte:today,$lt:tomorrow} });
    const allPayments = await Membership.find({ status:{$in:['active','expired']} }).select('amountPaid createdAt');
    const totalRevenue = allPayments.reduce((s,m)=>s+(m.amountPaid||0),0);
    const monthRevenue = allPayments.filter(m=>m.createdAt>=month1).reduce((s,m)=>s+(m.amountPaid||0),0);
    const todayRevenue = allPayments.filter(m=>m.createdAt>=today).reduce((s,m)=>s+(m.amountPaid||0),0);
    const nextWeek = new Date(today); nextWeek.setDate(today.getDate()+7);
    const expiringSoon = await Membership.countDocuments({ status:'active', endDate:{$gte:today,$lte:nextWeek} });
    res.json({ success:true, stats:{ totalUsers,verifiedUsers,activeMembers,newToday,newThisMonth,todayCheckins,totalRevenue,monthRevenue,todayRevenue,expiringSoon,unverified:totalUsers-verifiedUsers } });
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/revenue', async (req, res) => {
  try {
    const { period='monthly' } = req.query;
    if(period==='daily'){
      const days=[];
      for(let i=29;i>=0;i--){
        const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);
        const next=new Date(d);next.setDate(d.getDate()+1);
        const payments=await Membership.find({createdAt:{$gte:d,$lt:next},status:{$in:['active','expired']}});
        days.push({label:d.toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),revenue:payments.reduce((s,m)=>s+(m.amountPaid||0),0),count:payments.length});
      }
      return res.json({success:true,data:days});
    }
    const months=[];
    for(let i=11;i>=0;i--){
      const d=new Date();d.setDate(1);d.setHours(0,0,0,0);d.setMonth(d.getMonth()-i);
      const next=new Date(d);next.setMonth(d.getMonth()+1);
      const payments=await Membership.find({createdAt:{$gte:d,$lt:next},status:{$in:['active','expired']}});
      months.push({label:d.toLocaleDateString('en-IN',{month:'short',year:'2-digit'}),revenue:payments.reduce((s,m)=>s+(m.amountPaid||0),0),count:payments.length});
    }
    res.json({success:true,data:months});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/revenue/plans', async (req, res) => {
  try {
    const memberships = await Membership.find({status:{$in:['active','expired']}});
    const breakdown={};
    for(const m of memberships){
      const key=m.plan.name;
      if(!breakdown[key]) breakdown[key]={name:key,count:0,revenue:0};
      breakdown[key].count++;
      breakdown[key].revenue+=m.amountPaid||0;
    }
    res.json({success:true,data:Object.values(breakdown)});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/payments', async (req, res) => {
  try {
    const { page=1, limit=20 } = req.query;
    const payments = await Membership.find({status:{$in:['active','expired','cancelled']}})
      .populate('user','name email phone').sort({createdAt:-1}).limit(limit*1).skip((page-1)*limit);
    const total = await Membership.countDocuments({status:{$in:['active','expired','cancelled']}});
    res.json({success:true,payments,total});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/payments/pending', async (req, res) => {
  try {
    const pending = await Membership.find({status:'pending'}).populate('user','name email phone').sort({createdAt:-1});
    res.json({success:true,pending,count:pending.length});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/memberships/expiring', async (req, res) => {
  try {
    const today=new Date();today.setHours(0,0,0,0);
    const nextWeek=new Date(today);nextWeek.setDate(today.getDate()+7);
    const expiring=await Membership.find({status:'active',endDate:{$gte:today,$lte:nextWeek}})
      .populate('user','name email phone').sort({endDate:1});
    res.json({success:true,expiring});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/users', async (req, res) => {
  try {
    const { page=1, limit=20, search='' } = req.query;
    const q = search ? {$or:[{name:{$regex:search,$options:'i'}},{email:{$regex:search,$options:'i'}}],role:'user'} : {role:'user'};
    const users = await User.find(q).select('-password -otp').sort({createdAt:-1}).limit(limit*1).skip((page-1)*limit);
    const total = await User.countDocuments(q);
    const usersWithMem = await Promise.all(users.map(async u=>{
      const mem=await Membership.findOne({user:u._id,status:'active'});
      return {...u.toJSON(),activeMembership:mem?mem.plan.name:null,membershipExpiry:mem?.endDate};
    }));
    res.json({success:true,users:usersWithMem,pagination:{total,page:parseInt(page),pages:Math.ceil(total/limit)}});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Membership.deleteMany({user:req.params.id});
    res.json({success:true,message:'User deleted.'});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

router.get('/attendance/today', async (req, res) => {
  try {
    const today=new Date();today.setHours(0,0,0,0);
    const tomorrow=new Date(today);tomorrow.setDate(today.getDate()+1);
    const records=await Attendance.find({date:{$gte:today,$lt:tomorrow}}).populate('user','name email').sort({checkIn:-1});
    res.json({success:true,records,count:records.length});
  } catch(err){ res.status(500).json({success:false,message:'Server error.'}); }
});

module.exports = router;
