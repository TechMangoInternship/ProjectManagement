const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataFilePath = path.join(__dirname, '..', '..', 'data.json');

const loadItems = () => {
  if (fs.existsSync(dataFilePath)) {
    try {
      const data = fs.readFileSync(dataFilePath, 'utf8');
      const parsed = JSON.parse(data);
      return parsed.map(item => ({
        ...item,
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt)
      }));
    } catch (e) {
      return [];
    }
  }
  return [];
};

const saveItems = (items) => {
  fs.writeFileSync(dataFilePath, JSON.stringify(items, null, 2), 'utf8');
};

const getAll = async (projectName = '', version = '', searchQuery = '') => {
  let items = loadItems();
  let result = items.filter(item =>
    (item.projectName || '') === (projectName || '') &&
    (item.version || '') === (version || '')
  );
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    result = result.filter(item =>
      (item.task || '').toLowerCase().includes(q) ||
      (item.subTask || '').toLowerCase().includes(q)
    );
  }
  return result.sort((a, b) => a.createdAt - b.createdAt);
};

const create = async (data) => {
  let items = loadItems();

  // Get items for this project/version to determine next serial number
  const existing = items.filter(item =>
    (item.projectName || '') === (data.projectName || '') &&
    (item.version || '') === (data.version || '')
  );
  const maxSerial = existing.reduce((max, item) => Math.max(max, item.serialNo || 0), 0);

  const item = {
    _id: crypto.randomUUID(),
    projectName: data.projectName || '',
    version: data.version || '',
    serialNo: maxSerial + 1,
    task: data.task || '',
    subTask: data.subTask || '',
    plannedStartDate: data.plannedStartDate || '',
    plannedEndDate: data.plannedEndDate || '',
    actualStartDate: data.actualStartDate || '',
    actualEndDate: data.actualEndDate || '',
    percentage: parseFloat(data.percentage) || 0,
    milestone: data.milestone !== undefined ? data.milestone : false,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  items.push(item);
  saveItems(items);
  return item;
};

const update = async (id, data) => {
  let items = loadItems();
  const index = items.findIndex(item => item._id === id);
  if (index === -1) return null;

  const existing = items[index];

  // Validation: Planned End Date must be greater than Planned Start Date
  const plannedStart = data.plannedStartDate !== undefined ? data.plannedStartDate : existing.plannedStartDate;
  const plannedEnd = data.plannedEndDate !== undefined ? data.plannedEndDate : existing.plannedEndDate;
  if (plannedStart && plannedEnd && new Date(plannedEnd) <= new Date(plannedStart)) {
    return { error: 'Planned End Date must be greater than Planned Start Date' };
  }

  // Validation: Actual End Date must be greater than Actual Start Date
  const actualStart = data.actualStartDate !== undefined ? data.actualStartDate : existing.actualStartDate;
  const actualEnd = data.actualEndDate !== undefined ? data.actualEndDate : existing.actualEndDate;
  if (actualStart && actualEnd && new Date(actualEnd) <= new Date(actualStart)) {
    return { error: 'Actual End Date must be greater than Actual Start Date' };
  }

  // Validation: Percentage must be max 100
  const percentage = data.percentage !== undefined ? parseFloat(data.percentage) || 0 : existing.percentage;
  if (percentage > 100) {
    return { error: 'Percentage of completion cannot exceed 100' };
  }

  items[index] = {
    ...existing,
    task: data.task !== undefined ? data.task : existing.task,
    subTask: data.subTask !== undefined ? data.subTask : existing.subTask,
    plannedStartDate: data.plannedStartDate !== undefined ? data.plannedStartDate : existing.plannedStartDate,
    plannedEndDate: data.plannedEndDate !== undefined ? data.plannedEndDate : existing.plannedEndDate,
    actualStartDate: data.actualStartDate !== undefined ? data.actualStartDate : existing.actualStartDate,
    actualEndDate: data.actualEndDate !== undefined ? data.actualEndDate : existing.actualEndDate,
    percentage: data.percentage !== undefined ? parseFloat(data.percentage) || 0 : existing.percentage,
    milestone: data.milestone !== undefined ? data.milestone : existing.milestone,
    updatedAt: new Date()
  };

  saveItems(items);
  return items[index];
};

const remove = async (id) => {
  let items = loadItems();
  const index = items.findIndex(item => item._id === id);
  if (index === -1) return null;

  const deleted = items[index];
  items.splice(index, 1);
  saveItems(items);
  return deleted;
};

module.exports = { getAll, create, update, remove };
